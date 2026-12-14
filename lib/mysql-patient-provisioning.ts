import "server-only";

import { randomUUID } from "node:crypto";
import { callRuntimeProcedure } from "./mysql-client.ts";

const proofPattern = /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{21}[AQgw]\$[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]$/;

export type DemoPatientIdentityInput = {
  login: string;
  credentialProof: Buffer;
  givenName: string;
  familyName: string;
  birthDate: string;
  gender?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  street?: string | null;
  city?: string | null;
  postalDetails?: string | null;
};

export type DemoPatientDetailsInput = Omit<DemoPatientIdentityInput, "credentialProof">;

export type DemoPatientDetails = {
  login: string;
  givenName: string;
  familyName: string;
  birthDate: string;
  gender: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  street: string | null;
  city: string | null;
  postalDetails: string | null;
};

export type DemoPatientIdentity = DemoPatientDetails & { credentialProof: Buffer };

function requiredText(value: string, field: string, maxLength: number): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) {
    throw new Error(`${field} must contain between 1 and ${maxLength} characters.`);
  }
  return normalized;
}

function optionalText(value: string | null | undefined, field: string, maxLength: number): string | null {
  const normalized = value?.trim() ?? "";
  if (normalized.length > maxLength) throw new Error(`${field} must not exceed ${maxLength} characters.`);
  return normalized || null;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1000 || year > 9999) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day;
}

export function normalizeDemoPatientDetails(input: DemoPatientDetailsInput): DemoPatientDetails {
  if (
    typeof input.login !== "string"
    || !input.login
    || input.login.length > 320
    || input.login.trim() !== input.login
  ) {
    throw new Error("Account login must be nonempty, at most 320 characters, and have no surrounding whitespace.");
  }
  if (!validDate(input.birthDate)) throw new Error("Date of birth must be a valid YYYY-MM-DD date.");

  return {
    login: input.login,
    givenName: requiredText(input.givenName, "Given name", 255),
    familyName: requiredText(input.familyName, "Family name", 255),
    birthDate: input.birthDate,
    gender: optionalText(input.gender, "Gender", 100),
    contactEmail: optionalText(input.contactEmail, "Email", 320),
    contactPhone: optionalText(input.contactPhone, "Phone", 40),
    street: optionalText(input.street, "Street", 512),
    city: optionalText(input.city, "City", 255),
    postalDetails: optionalText(input.postalDetails, "Postal details", 255)
  };
}

export function normalizeDemoPatientIdentity(input: DemoPatientIdentityInput): DemoPatientIdentity {
  const details = normalizeDemoPatientDetails(input);
  if (
    !Buffer.isBuffer(input.credentialProof)
    || input.credentialProof.some((byte) => byte > 0x7f)
    || !proofPattern.test(input.credentialProof.toString("ascii"))
  ) {
    throw new Error("Credential proof must use the fixed Argon2id profile.");
  }
  return { ...details, credentialProof: input.credentialProof };
}

export async function provisionDemoPatient(input: DemoPatientIdentityInput): Promise<{
  patientId: string;
  accountId: string;
}> {
  const patientId = `DEMO-PAT-${randomUUID()}`;
  const accountId = `DEMO-ACC-${randomUUID()}`;
  const identity = normalizeDemoPatientIdentity(input);
  const results = await callRuntimeProcedure("patient_provisioner", "app_patient_provision_demo", [
    patientId,
    accountId,
    identity.login,
    identity.credentialProof,
    identity.givenName,
    identity.familyName,
    identity.contactEmail,
    identity.contactPhone,
    identity.street,
    identity.city,
    identity.postalDetails,
    identity.birthDate,
    identity.gender
  ]);
  const row = results.length === 1 && results[0].length === 1 ? results[0][0] : undefined;
  if (row?.patientId !== patientId || row.accountId !== accountId) {
    throw new Error("MySQL did not confirm the expected patient account.");
  }
  return { patientId, accountId };
}
