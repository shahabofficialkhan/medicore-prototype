import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { callRuntimeProcedure } from "./mysql-client.ts";
import { verifyPasswordProof } from "./mysql-credentials.ts";

export const staffCookie = "swcare-staff-session";
export type StaffDbRole = "doctor" | "desk" | "admin";
export type StaffApiRole = "DOCTOR" | "RECEPTIONIST" | "ADMINISTRATOR";

export type StaffActor = {
  personCode: string;
  role: StaffApiRole;
  dbRole: StaffDbRole;
  hospitalCode: string | null;
  branchCode: string | null;
};

const DB_TO_API_ROLE: Record<StaffDbRole, StaffApiRole> = {
  doctor: "DOCTOR",
  desk: "RECEPTIONIST",
  admin: "ADMINISTRATOR"
};

const digest = (token: string) => createHash("sha256").update(Buffer.from(token, "hex")).digest();

export const staffToken = (request: Request) =>
  request.headers
    .get("cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(staffCookie + "="))
    ?.slice(staffCookie.length + 1) ?? null;

export function toPublicStaffActor(actor: StaffActor) {
  return {
    role: actor.role,
    personCode: actor.personCode,
    hospitalCode: actor.hospitalCode,
    branchCode: actor.branchCode
  };
}

export async function staffSession(token: string | null): Promise<StaffActor | null> {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  for (const dbRole of ["doctor", "desk", "admin"] as const) {
    const row = (await callRuntimeProcedure(dbRole, "app_staff_get_session", [digest(token)]))[0]?.[0];
    if (row && row.role === dbRole && typeof row.personCode === "string") {
      return {
        personCode: row.personCode,
        role: DB_TO_API_ROLE[dbRole],
        dbRole,
        hospitalCode: typeof row.hospitalCode === "string" ? row.hospitalCode : null,
        branchCode: typeof row.branchCode === "string" ? row.branchCode : null
      };
    }
  }
  return null;
}

export async function loginStaff(login: string, password: string) {
  if (!login || login.length > 320 || login.trim() !== login || !password || password.length > 128) return null;
  for (const dbRole of ["doctor", "desk", "admin"] as const) {
    const row = (await callRuntimeProcedure(dbRole, "app_staff_lookup_login", [login]))[0]?.[0];
    if (!row || !(await verifyPasswordProof(password, row.CREDENTIAL_PROOF))) continue;
    if ((row.kind === "doctor" && dbRole !== "doctor") || (row.kind === "staff" && dbRole === "doctor")) continue;
    const token = randomBytes(32).toString("hex");
    try {
      await callRuntimeProcedure(dbRole, "app_staff_open_session", [row.ACCOUNT_CODE as string, digest(token), dbRole]);
    } catch {
      continue;
    }
    const actor = await staffSession(token);
    if (actor) return { token, actor };
  }
  return null;
}

export async function logoutStaff(token: string | null) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return;
  for (const dbRole of ["doctor", "desk", "admin"] as const) {
    await callRuntimeProcedure(dbRole, "app_staff_revoke_session", [digest(token)]);
  }
}

export const staffError = (code: string, status: number, message?: string) =>
  Response.json(
    { error: { code, message: message ?? code.replaceAll("_", " ") } },
    { status, headers: { "Cache-Control": "no-store" } }
  );

export async function requireStaff(
  request: Request,
  allowedDbRoles?: StaffDbRole | StaffDbRole[]
): Promise<{ ok: true; actor: StaffActor } | { ok: false; response: Response }> {
  if (process.env.SWCARE_DB_DRIVER !== "mysql") {
    return { ok: false, response: staffError("MYSQL_REQUIRED", 503, "MySQL backend is required.") };
  }
  const actor = await staffSession(staffToken(request));
  if (!actor) {
    return { ok: false, response: staffError("UNAUTHORIZED", 401, "Staff authentication is required.") };
  }
  if (allowedDbRoles) {
    const allowed = Array.isArray(allowedDbRoles) ? allowedDbRoles : [allowedDbRoles];
    if (!allowed.includes(actor.dbRole)) {
      return { ok: false, response: staffError("FORBIDDEN", 403, "Insufficient scope for this operation.") };
    }
  }
  return { ok: true, actor };
}

export function mapStaffDbError(error: unknown): Response {
  const err = error as { code?: string; errno?: number; sqlState?: string; sqlMessage?: string; message?: string };
  const code = err?.code ?? "";
  const msg = err?.sqlMessage ?? err?.message ?? "";
  if (code === "ER_PROCACCESS_DENIED_ERROR" || code === "ER_TABLEACCESS_DENIED_ERROR" || msg.includes("C10") || msg.includes("denied")) {
    return staffError("FORBIDDEN", 403, "Database authorization denied this operation.");
  }
  if (err?.sqlState === "45000" || err?.errno === 1644) {
    if (msg.includes("C34 whole UTC seconds")) {
      return staffError("INVALID_INPUT", 422, "Whole UTC seconds (YYYY-MM-DD HH:MM:SS) are required.");
    }
    if (msg.includes("Unknown bed")) {
      return staffError("NOT_FOUND", 404, "Specified ward or bed was not found.");
    }
    return staffError("CONFLICT", 409, msg || "Operation rejected by database integrity rules.");
  }
  if (code === "ER_DUP_ENTRY" || err?.errno === 1062) {
    return staffError("CONFLICT", 409, "Duplicate identifier or active occupancy conflict.");
  }
  if (code === "ER_NO_REFERENCED_ROW_2" || err?.errno === 1452) {
    return staffError("NOT_FOUND", 404, "Referenced patient, doctor, or branch record was not found.");
  }
  return staffError("DATABASE_ERROR", 503, "Database operation failed.");
}
