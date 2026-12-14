import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { argon2Sync, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

function createArgon2idProof(password: string): Buffer {
  const salt = randomBytes(16);
  const tag = argon2Sync("argon2id", {
    message: Buffer.from(password, "utf8"),
    nonce: salt,
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2
  });
  const phc = `$argon2id$v=19$m=19456,t=2,p=1$${salt.toString("base64").replace(/=+$/g, "")}$${tag
    .toString("base64")
    .replace(/=+$/g, "")}`;
  return Buffer.from(phc, "ascii");
}

const require = createRequire(import.meta.url);
const mysql = require("mysql2/promise") as typeof import("mysql2/promise");

const repoRoot = process.cwd();
const mysqlDir = path.join(repoRoot, "database", "mysql");
const sandboxScript = path.join(mysqlDir, "sandbox.sh");

function runMysqlFile(socketPath: string, db: string, sql: string) {
  execFileSync(
    "mysql",
    ["--no-defaults", "--no-login-paths", "--protocol=SOCKET", `--socket=${socketPath}`, "-uroot", "--default-character-set=utf8mb4", db],
    { input: sql, stdio: ["pipe", "ignore", "pipe"] }
  );
}

async function waitForServer(port: number) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/staff/session`);
      if (res.status === 401 || res.status === 200) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Next.js server did not become ready.");
}

async function main() {
  const sandboxDir = execFileSync(sandboxScript, ["init"], { encoding: "utf8" }).trim();
  const socketPath = path.join(sandboxDir, "mysql.sock");
  const schema = `swcare_staff_${randomBytes(4).toString("hex")}`;
  const prefix = `sw_${randomBytes(3).toString("hex")}`;
  const passwords = {
    doctor: randomBytes(18).toString("base64url"),
    desk: randomBytes(18).toString("base64url"),
    admin: randomBytes(18).toString("base64url"),
    staff_auth: randomBytes(18).toString("base64url")
  };
  const demoPasses = {
    doctor: `Dr-${randomBytes(10).toString("base64url")}`,
    desk: `Dk-${randomBytes(10).toString("base64url")}`,
    admin: `Ad-${randomBytes(10).toString("base64url")}`
  };

  let serverProc: ReturnType<typeof spawn> | null = null;
  const adminConn = await mysql.createConnection({ socketPath, user: "root", timezone: "+00:00" });

  try {
    await adminConn.query(`CREATE DATABASE \`${schema}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin`);
    for (const file of [
      "01_schema.sql",
      "02_integrity.sql",
      "03_scheduling.sql",
      "04_care.sql",
      "05_seed.sql",
      "06_reports.sql",
      "07_queries.sql",
      "qa/staff_support.sql"
    ]) {
      runMysqlFile(socketPath, schema, fs.readFileSync(path.join(mysqlDir, file), "utf8"));
    }

    const staffGrants = [
      "publish_session", "block_doctor", "start_visit", "complete_visit", "issue_rx", "amend_visit", "doctor_summary",
      "app_staff_get_session", "app_staff_revoke_session", "app_staff_queue"
    ];
    const deskGrants = [
      "branch_stays", "branch_beds", "check_in", "admit_patient", "transfer_patient", "discharge_patient",
      "app_staff_get_session", "app_staff_revoke_session", "app_staff_queue"
    ];
    const adminGrants = [
      "hospital_overview", "branch_stays", "branch_beds", "admit_patient", "transfer_patient", "discharge_patient",
      "app_staff_get_session", "app_staff_revoke_session", "app_staff_queue"
    ];
    const staffAuthGrants = ["app_staff_lookup_login", "app_staff_open_session"];
    const roleGrants: Record<"doctor" | "desk" | "admin" | "staff_auth", string[]> = {
      doctor: staffGrants,
      desk: deskGrants,
      admin: adminGrants,
      staff_auth: staffAuthGrants
    };

    for (const role of ["doctor", "desk", "admin", "staff_auth"] as const) {
      const user = `${prefix}_u_${role}`;
      const roleName = `${prefix}_${role}`;
      await adminConn.query(`CREATE ROLE ?`, [roleName]);
      for (const proc of roleGrants[role]) {
        await adminConn.query(`GRANT EXECUTE ON PROCEDURE \`${schema}\`.\`${proc}\` TO ?`, [roleName]);
      }
      await adminConn.query(`CREATE USER ?@'localhost' IDENTIFIED BY ?`, [user, passwords[role]]);
      await adminConn.query(`GRANT ? TO ?@'localhost'`, [roleName, user]);
      await adminConn.query(`SET DEFAULT ROLE ? TO ?@'localhost'`, [roleName, user]);
    }
    await adminConn.query(`FLUSH PRIVILEGES`);

    for (const [login, pass] of [
      ["saad@example.test", demoPasses.doctor],
      ["desk.demo", demoPasses.desk],
      ["admin.demo", demoPasses.admin]
    ] as const) {
      const proof = createArgon2idProof(pass);
      await adminConn.execute(`UPDATE \`${schema}\`.\`ACCOUNT\` SET \`CREDENTIAL_PROOF\` = ? WHERE \`LOGIN\` = ?`, [proof, login]);
    }

    const port = 4049;
    serverProc = spawn("npx", ["next", "start", "-p", String(port)], {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        SWCARE_DB_DRIVER: "mysql",
        SWCARE_MYSQL_SOCKET: socketPath,
        SWCARE_MYSQL_DATABASE: schema,
        SWCARE_MYSQL_DOCTOR_USER: `${prefix}_u_doctor`,
        SWCARE_MYSQL_DOCTOR_PASSWORD: passwords.doctor,
        SWCARE_MYSQL_DESK_USER: `${prefix}_u_desk`,
        SWCARE_MYSQL_DESK_PASSWORD: passwords.desk,
        SWCARE_MYSQL_ADMIN_USER: `${prefix}_u_admin`,
        SWCARE_MYSQL_ADMIN_PASSWORD: passwords.admin,
        SWCARE_MYSQL_STAFF_AUTH_USER: `${prefix}_u_staff_auth`,
        SWCARE_MYSQL_STAFF_AUTH_PASSWORD: passwords.staff_auth
      }
    });

    await waitForServer(port);
    const base = `http://127.0.0.1:${port}`;

    // Negative DB privilege check: runtime doctor/desk/admin cannot call app_staff_lookup_login or app_staff_open_session
    const docDbConn = await mysql.createConnection({
      socketPath,
      database: schema,
      user: `${prefix}_u_doctor`,
      password: passwords.doctor,
      timezone: "+00:00"
    });
    try {
      await assert.rejects(() => docDbConn.query("CALL app_staff_lookup_login('admin.demo')"));
      await assert.rejects(() => docDbConn.query("CALL app_staff_open_session('AC5', UNHEX(REPEAT('00', 32)), 'admin')"));
    } finally {
      await docDbConn.end();
    }

    // 1. Unauthenticated -> 401 & invalid login -> 401
    const unauth = await fetch(`${base}/api/staff/session`);
    assert.equal(unauth.status, 401);
    const badLogin = await fetch(`${base}/api/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: "desk.demo", password: "wrong-password" })
    });
    assert.equal(badLogin.status, 401);

    // 2. Receptionist login -> OPD check-in + IPD beds, stays, admit, transfer, discharge
    const deskLogin = await fetch(`${base}/api/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: "desk.demo", password: demoPasses.desk })
    });
    assert.equal(deskLogin.status, 200);
    const deskActor = await deskLogin.json();
    assert.equal(deskActor.role, "RECEPTIONIST");
    const deskCookie = deskLogin.headers.get("set-cookie")!.split(";")[0];

    const deskQueue = await fetch(`${base}/api/staff/appointments?branch=B01&date=2025-05-12`, {
      headers: { Cookie: deskCookie }
    });
    assert.equal(deskQueue.status, 200);

    const checkIn = await fetch(`${base}/api/staff/appointments/BK3/check-in`, {
      method: "POST",
      headers: { Cookie: deskCookie, "Content-Type": "application/json" },
      body: "{}"
    });
    assert.equal(checkIn.status, 200);

    // Duplicate check-in -> 409, cross-branch -> 403
    const dupCheckIn = await fetch(`${base}/api/staff/appointments/BK3/check-in`, {
      method: "POST",
      headers: { Cookie: deskCookie, "Content-Type": "application/json" },
      body: "{}"
    });
    assert.equal(dupCheckIn.status, 409);
    const crossBranch = await fetch(`${base}/api/staff/branches/B02/beds`, { headers: { Cookie: deskCookie } });
    assert.equal(crossBranch.status, 403);

    const beds = await fetch(`${base}/api/staff/branches/B01/beds`, { headers: { Cookie: deskCookie } });
    assert.equal(beds.status, 200);
    const bedsJson = await beds.json();
    assert.ok(Array.isArray(bedsJson.beds) && bedsJson.beds.length > 0);

    const stays = await fetch(`${base}/api/staff/branches/B01/stays`, { headers: { Cookie: deskCookie } });
    assert.equal(stays.status, 200);

    const admit = await fetch(`${base}/api/staff/admissions`, {
      method: "POST",
      headers: { Cookie: deskCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        stayReference: "STAY_HTTP_1",
        patientCode: "P01",
        branchCode: "B01",
        movementCode: "MV_HTTP_1",
        wardCode: "W1",
        bedNumber: "07",
        doctorCode: "D01",
        time: "2025-05-16 01:00:00"
      })
    });
    assert.equal(admit.status, 201);

    const transfer = await fetch(`${base}/api/staff/admissions/STAY_HTTP_1/transfers`, {
      method: "POST",
      headers: { Cookie: deskCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        movementCode: "MV_HTTP_2",
        wardCode: "W1",
        bedNumber: "08",
        doctorCode: "D01",
        time: "2025-05-16 02:00:00"
      })
    });
    assert.equal(transfer.status, 200);

    const discharge = await fetch(`${base}/api/staff/admissions/STAY_HTTP_1/discharge`, {
      method: "POST",
      headers: { Cookie: deskCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ doctorCode: "D01", time: "2025-05-16 03:00:00" })
    });
    assert.equal(discharge.status, 200);

    // 3. Doctor login -> start consultation + complete consultation
    const docLogin = await fetch(`${base}/api/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: "saad@example.test", password: demoPasses.doctor })
    });
    assert.equal(docLogin.status, 200);
    const docActor = await docLogin.json();
    assert.equal(docActor.role, "DOCTOR");
    const docCookie = docLogin.headers.get("set-cookie")!.split(";")[0];

    const startVisit = await fetch(`${base}/api/staff/consultations`, {
      method: "POST",
      headers: { Cookie: docCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ visitCode: "VIS_HTTP_1", reference: "BK3", complaint: "Fictional cough" })
    });
    assert.equal(startVisit.status, 200);

    const completeVisit = await fetch(`${base}/api/staff/consultations/VIS_HTTP_1/complete`, {
      method: "POST",
      headers: { Cookie: docCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ plan: "Fictional rest and hydration" })
    });
    assert.equal(completeVisit.status, 200);
    const completeJson = await completeVisit.json();
    assert.equal(completeJson.outcome, "COMPLETED");
    assert.equal(completeJson.releaseState, "PRIVATE");

    // 4. Admin login -> hospital overview
    const adminLogin = await fetch(`${base}/api/staff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: "admin.demo", password: demoPasses.admin })
    });
    assert.equal(adminLogin.status, 200);
    const adminActor = await adminLogin.json();
    assert.equal(adminActor.role, "ADMINISTRATOR");
    const adminCookie = adminLogin.headers.get("set-cookie")!.split(";")[0];

    const overview = await fetch(`${base}/api/staff/hospital/overview?date=2025-05-12`, {
      headers: { Cookie: adminCookie }
    });
    assert.equal(overview.status, 200);
    const overviewJson = await overview.json();
    assert.ok("branches" in overviewJson && "completedVisits" in overviewJson === false);

    // Admin IPD access on own hospital branch B01 -> 200
    const adminBeds = await fetch(`${base}/api/staff/branches/B01/beds`, { headers: { Cookie: adminCookie } });
    assert.equal(adminBeds.status, 200);

    // 5. Logout -> 401
    const logout = await fetch(`${base}/api/staff/logout`, {
      method: "POST",
      headers: { Cookie: adminCookie }
    });
    assert.equal(logout.status, 200);
    const afterLogout = await fetch(`${base}/api/staff/session`, { headers: { Cookie: adminCookie } });
    assert.equal(afterLogout.status, 401);

    console.log("ALL LIVE HTTP STAFF OPD + IPD SMOKE CHECKS PASSED");
  } finally {
    if (serverProc) serverProc.kill("SIGTERM");
    await adminConn.end();
    try {
      execFileSync(sandboxScript, ["stop", sandboxDir], { stdio: "ignore" });
    } catch {
      // ignore
    }
    fs.rmSync(sandboxDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
