import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { callRuntimeProcedure } from "./mysql-client.ts";
import { verifyPasswordProof } from "./mysql-credentials.ts";
import { formatUtcMysqlDateTimeIso } from "./mysql-values.ts";
import type { PatientActor, PatientVisit } from "./patient-store.ts";

export const patientSessionCookieName = "swcare-patient-session";

type MysqlRow = Record<string, unknown>;

function firstRow(resultSets: MysqlRow[][]): MysqlRow | undefined {
  return resultSets[0]?.[0];
}

function stringField(row: MysqlRow, name: string): string {
  const value = row[name];
  if (typeof value !== "string") {
    throw new Error(`MySQL patient response is missing ${name}.`);
  }
  return value;
}

function nullableStringField(row: MysqlRow, name: string): string | null {
  const value = row[name];
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new Error(`MySQL patient response has an invalid ${name}.`);
  }
  return value;
}

function patientFromRow(row: MysqlRow): PatientActor {
  return {
    id: stringField(row, "id"),
    name: stringField(row, "name"),
    email: nullableStringField(row, "email"),
    contact: nullableStringField(row, "contact"),
    dateOfBirth: nullableStringField(row, "dateOfBirth"),
    sex: nullableStringField(row, "sex")
  };
}

function sessionDigest(token: string): Buffer {
  return createHash("sha256").update(Buffer.from(token, "hex")).digest();
}

export function patientSessionTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const cookie = cookieHeader.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${patientSessionCookieName}=`));
  const token = cookie?.slice(patientSessionCookieName.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export function hasPatientSessionCookie(request: Request): boolean {
  return request.headers.get("cookie")?.split(";").some(
    (part) => part.trim().startsWith(`${patientSessionCookieName}=`)
  ) ?? false;
}

export async function authenticateMysqlPatient(
  login: string,
  password: string
): Promise<{ profile: PatientActor; token: string } | null> {
  if (
    !login
    || login.length > 320
    || login.trim() !== login
    || !password
    || password.length > 128
  ) {
    return null;
  }

  const loginRow = firstRow(await callRuntimeProcedure("patient", "app_patient_lookup_login", [login]));
  const verified = await verifyPasswordProof(password, loginRow?.CREDENTIAL_PROOF);
  if (!loginRow || !verified) return null;

  const accountCode = stringField(loginRow, "ACCOUNT_CODE");
  const token = randomBytes(32).toString("hex");
  let opened: MysqlRow | undefined;
  try {
    opened = firstRow(await callRuntimeProcedure(
      "patient",
      "app_patient_open_session",
      [accountCode, sessionDigest(token)]
    ));
  } catch (error) {
    if (error instanceof Error && error.message.includes("C10 patient account unavailable")) return null;
    throw error;
  }
  if (!opened) throw new Error("MySQL did not return the opened patient session.");
  return { profile: patientFromRow(opened), token };
}

export async function getMysqlPatientSession(token: string): Promise<PatientActor | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const row = firstRow(await callRuntimeProcedure(
    "patient",
    "app_patient_get_session",
    [sessionDigest(token)]
  ));
  return row ? patientFromRow(row) : null;
}

export async function revokeMysqlPatientSession(token: string): Promise<void> {
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  await callRuntimeProcedure("patient", "app_patient_revoke_session", [sessionDigest(token)]);
}

export async function listMysqlPatientBookings(patientCode: string): Promise<PatientVisit[]> {
  const resultSets = await callRuntimeProcedure("patient", "app_patient_bookings", [patientCode, patientCode]);
  return (resultSets[0] ?? []).map((row) => {
    const startsAt = stringField(row, "startsAt");
    const consultationMode = stringField(row, "consultationMode");
    if (consultationMode !== "ONLINE" && consultationMode !== "IN_PERSON") {
      throw new Error("MySQL patient booking response has an invalid consultationMode.");
    }
    const fee = nullableStringField(row, "feePKR");
    return {
      slotId: stringField(row, "slotId"),
      doctorName: stringField(row, "doctorName"),
      specialty: nullableStringField(row, "specialty"),
      clinicName: stringField(row, "clinicName"),
      area: nullableStringField(row, "area"),
      consultationMode,
      startsAt: formatUtcMysqlDateTimeIso(startsAt),
      reference: stringField(row, "reference"),
      attendeeName: stringField(row, "attendeeName"),
      feePKR: fee,
      status: stringField(row, "status")
    };
  });
}
