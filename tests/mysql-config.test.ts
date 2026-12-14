import assert from "node:assert/strict";
import test from "node:test";
import { readMysqlRuntimeConfig, type RuntimeDatabaseRole } from "../lib/mysql-config.ts";
import { callRuntimeProcedure } from "../lib/mysql-client.ts";
import { readProcedureResultSets } from "../lib/mysql-results.ts";
import { requireSqliteDriver } from "../lib/database-mode.ts";
import { formatUtcMysqlDateTimeIso, requireUtcMysqlDateTime } from "../lib/mysql-values.ts";
import { GET as getPatient } from "../app/api/patient/route.ts";
import { GET as getSlots } from "../app/api/slots/route.ts";
import { POST as postBooking } from "../app/api/bookings/route.ts";
import { validateMysqlSlotFilters } from "../lib/slot-filters.ts";

function environment(role: RuntimeDatabaseRole): Record<string, string> {
  const prefix = `SWCARE_MYSQL_${role.toUpperCase()}`;
  return {
    SWCARE_DB_DRIVER: "mysql",
    SWCARE_MYSQL_SOCKET: "/tmp/swcare.test/mysql.sock",
    SWCARE_MYSQL_DATABASE: "swcare_demo_test",
    [`${prefix}_USER`]: "restricted_user",
    [`${prefix}_PASSWORD`]: "fictional-test-secret"
  };
}

test("requires explicit MySQL selection and role-specific credentials", () => {
  assert.throws(
    () => readMysqlRuntimeConfig("patient", { SWCARE_DB_DRIVER: "sqlite" }),
    /SWCARE_DB_DRIVER must be set to mysql/
  );

  assert.throws(
    () => readMysqlRuntimeConfig("desk", { SWCARE_DB_DRIVER: "mysql" }),
    /SWCARE_MYSQL_SOCKET must be an absolute private-socket path/
  );

  const config = environment("admin");
  delete config.SWCARE_MYSQL_ADMIN_PASSWORD;
  assert.throws(
    () => readMysqlRuntimeConfig("admin", config),
    /Both SWCARE_MYSQL_ADMIN_USER and SWCARE_MYSQL_ADMIN_PASSWORD are required/
  );
});

test("accepts only a private socket and a safe isolated schema name", () => {
  const config = environment("patient");
  assert.deepEqual(readMysqlRuntimeConfig("patient", config), {
    socketPath: "/tmp/swcare.test/mysql.sock",
    database: "swcare_demo_test",
    user: "restricted_user",
    password: "fictional-test-secret"
  });

  assert.throws(
    () => readMysqlRuntimeConfig("patient", { ...config, SWCARE_MYSQL_DATABASE: "other.schema" }),
    /valid isolated schema name/
  );
  assert.throws(
    () => readMysqlRuntimeConfig("patient", { ...config, SWCARE_MYSQL_SOCKET: "localhost:3306" }),
    /absolute private-socket path/
  );

  assert.deepEqual(readMysqlRuntimeConfig("patient_provisioner", environment("patient_provisioner")), {
    socketPath: "/tmp/swcare.test/mysql.sock",
    database: "swcare_demo_test",
    user: "restricted_user",
    password: "fictional-test-secret"
  });
});

test("the provisioner pool can execute only its approved provisioning routine", async () => {
  await assert.rejects(
    callRuntimeProcedure("patient_provisioner", "app_patient_lookup_login", ["Fictional.Patient"]),
    /not granted to the patient_provisioner runtime pool/
  );
  await assert.rejects(
    callRuntimeProcedure("patient", "app_patient_provision_demo", []),
    /not granted to the patient runtime pool/
  );
});

test("validates exact UTC DATETIME text without converting its microseconds", () => {
  const timestamp = "2026-12-14 08:10:11.123456";
  assert.equal(requireUtcMysqlDateTime(timestamp), timestamp);
  assert.equal(formatUtcMysqlDateTimeIso(timestamp), "2026-12-14T08:10:11.123456Z");
  assert.equal(requireUtcMysqlDateTime("2026-12-14 08:10:11"), "2026-12-14 08:10:11");

  for (const invalid of [
    "2026-02-30 08:10:11",
    "2026-12-14T08:10:11Z",
    "2026-12-14 08:10:11.1234567",
    "2026-12-14 24:00:00"
  ]) {
    assert.throws(() => requireUtcMysqlDateTime(invalid));
  }
});

test("validates multi-city and online MySQL slot filters without SQLite area fallback", () => {
  const valid = validateMysqlSlotFilters(new URLSearchParams(
    "city=Lahore&date=2026-12-15&after=17%3A30&doctorName=Dr%20Saad&specialty=General%20medicine"
  ));
  assert.deepEqual(valid, {
    ok: true,
    filters: {
      city: "Lahore",
      date: "2026-12-15",
      after: "17:30",
      doctorName: "Dr Saad",
      specialty: "General medicine",
      mode: "IN_PERSON",
      locationId: undefined
    }
  });
  assert.equal(validateMysqlSlotFilters(new URLSearchParams("city=Karachi")).ok, true);
  assert.equal(validateMysqlSlotFilters(new URLSearchParams("mode=ONLINE")).ok, true);
  assert.equal(validateMysqlSlotFilters(new URLSearchParams("mode=ONLINE&city=Lahore")).ok, false);
  assert.equal(validateMysqlSlotFilters(new URLSearchParams("area=johar-town")).ok, false);
  assert.equal(validateMysqlSlotFilters(new URLSearchParams(`city=Lahore&doctorName=${"x".repeat(256)}`)).ok, false);
});

test("keeps MySQL slot search city-scoped and refuses the SQLite route", async () => {
  const previous = process.env.SWCARE_DB_DRIVER;
  try {
    process.env.SWCARE_DB_DRIVER = "mysql";
    const unavailable = requireSqliteDriver();
    assert.equal(unavailable?.status, 503);
    assert.deepEqual(await unavailable?.json(), {
      error: {
        code: "DATABASE_DRIVER_UNAVAILABLE",
        message: "This endpoint is not yet integrated with MySQL. SQLite fallback is disabled."
      }
    });
    const patientStatus = await getPatient(new Request("http://localhost/api/patient"));
    assert.equal(patientStatus.status, 200);
    assert.deepEqual(await patientStatus.json(), { signedIn: false, registrationAvailable: false });
    const neighborhoodSearch = await getSlots(new Request("http://localhost/api/slots?area=johar-town"));
    assert.equal(neighborhoodSearch.status, 400);
    assert.equal((await neighborhoodSearch.json()).error.code, "INVALID_INPUT");

    delete process.env.SWCARE_DB_DRIVER;
    assert.equal(requireSqliteDriver()?.status, 503);

    process.env.SWCARE_DB_DRIVER = "sqlite";
    assert.equal(requireSqliteDriver(), null);
    assert.equal(requireSqliteDriver({ SWCARE_DB_DRIVER: "sqlite", NODE_ENV: "production" })?.status, 503);
  } finally {
    if (previous === undefined) delete process.env.SWCARE_DB_DRIVER;
    else process.env.SWCARE_DB_DRIVER = previous;
  }
});

test("MySQL booking requires the patient session and rejects guest booking data", async () => {
  const previous = process.env.SWCARE_DB_DRIVER;
  try {
    process.env.SWCARE_DB_DRIVER = "mysql";
    const unauthenticated = await postBooking(new Request("http://localhost/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId: "MAIN-1", requestId: "request-01", patientId: "P01" })
    }));
    assert.equal(unauthenticated.status, 401);
    assert.equal((await unauthenticated.json()).error.code, "UNAUTHORIZED");

    const guest = await postBooking(new Request("http://localhost/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slotId: "MAIN-1",
        requestId: "request-02",
        patientId: "P01",
        guest: { name: "Fictional Guest", contact: "guest@example.test" }
      })
    }));
    assert.equal(guest.status, 400);
    assert.equal((await guest.json()).error.code, "INVALID_INPUT");
  } finally {
    if (previous === undefined) delete process.env.SWCARE_DB_DRIVER;
    else process.env.SWCARE_DB_DRIVER = previous;
  }
});

test("MySQL patient enrollment is explicitly unavailable rather than falling back to SQLite", async () => {
  const previous = process.env.SWCARE_DB_DRIVER;
  try {
    process.env.SWCARE_DB_DRIVER = "mysql";
    const response = await (await import("../app/api/patient/route.ts")).POST(new Request("http://localhost/api/patient", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "register", name: "Fictional Patient" })
    }));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, "PATIENT_ENROLLMENT_UNAVAILABLE");
  } finally {
    if (previous === undefined) delete process.env.SWCARE_DB_DRIVER;
    else process.env.SWCARE_DB_DRIVER = previous;
  }
});

test("preserves every result set from a stored procedure and ignores only its final OK packet", () => {
  const packet = [
    [{ movement: "MV1" }],
    [{ ward: "W1", occupied: "2" }],
    { affectedRows: 0, fieldCount: 0, serverStatus: 2, insertId: 0, warningStatus: 0 }
  ];

  assert.deepEqual(readProcedureResultSets(packet), [
    [{ movement: "MV1" }],
    [{ ward: "W1", occupied: "2" }]
  ]);
  assert.deepEqual(readProcedureResultSets([
    [],
    { affectedRows: 0, fieldCount: 0, serverStatus: 2 }
  ]), [[]]);
  assert.deepEqual(readProcedureResultSets({
    affectedRows: 1,
    fieldCount: 0,
    serverStatus: 2
  }), []);
});

test("rejects malformed or unexpected stored-procedure packets", () => {
  assert.throws(() => readProcedureResultSets(null), /unexpected stored-procedure response/);
  assert.throws(() => readProcedureResultSets([[null]]), /malformed stored-procedure result set/);
  assert.throws(() => readProcedureResultSets([[{ row: 1 }], "unexpected"]), /unexpected stored-procedure result/);
});
