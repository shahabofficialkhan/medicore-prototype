import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  callRuntimeProcedure,
  closeRuntimePools
} from "../lib/mysql-client.ts";
import { createPasswordProof, verifyPasswordProof } from "../lib/mysql-credentials.ts";
import { provisionDemoPatient } from "../lib/mysql-patient-provisioning.ts";

const database = process.env.SWCARE_MYSQL_DATABASE ?? "";
const login = process.env.SWCARE_PROVISIONING_SMOKE_LOGIN ?? "";
if (
  process.env.SWCARE_DB_DRIVER !== "mysql"
  || process.env.SWCARE_PROVISIONING_SMOKE_DISPOSABLE !== "I_UNDERSTAND"
  || !/^qa[0-9a-f]{32}$/.test(database)
  || !/^swcare\.provisioning\.[a-f0-9]{16}$/.test(login)
) {
  throw new Error("Provisioning smoke requires its disposable-schema confirmation and fictional test login.");
}

const password = process.env.SWCARE_PROVISIONING_SMOKE_PASSWORD ?? randomBytes(32).toString("base64url");
const credentialProof = await createPasswordProof(password);
try {
  const identity = {
    login,
    credentialProof,
    givenName: process.env.SWCARE_PROVISIONING_SMOKE_GIVEN_NAME ?? "Fictional",
    familyName: process.env.SWCARE_PROVISIONING_SMOKE_FAMILY_NAME ?? "Provisioning QA",
    birthDate: "2000-02-29"
  };
  const created = await provisionDemoPatient(identity);
  const lookup = await callRuntimeProcedure("patient", "app_patient_lookup_login", [login]);
  assert.equal(lookup.length, 1);
  assert.equal(lookup[0].length, 1);
  assert.equal(lookup[0][0].ACCOUNT_CODE, created.accountId);
  assert.equal(await verifyPasswordProof(password, lookup[0][0].CREDENTIAL_PROOF), true);

  let duplicateRejected = false;
  try {
    await provisionDemoPatient(identity);
  } catch (error) {
    duplicateRejected = typeof error === "object"
      && error !== null
      && "code" in error
      && error.code === "ER_DUP_ENTRY";
  }
  assert.equal(duplicateRejected, true);

  const replayLookup = await callRuntimeProcedure("patient", "app_patient_lookup_login", [login]);
  assert.equal(replayLookup.length, 1);
  assert.equal(replayLookup[0].length, 1);
  assert.equal(replayLookup[0][0].ACCOUNT_CODE, created.accountId);
  console.log("PASS fictional patient provisioning, Argon2id login proof, duplicate prevention");
} finally {
  credentialProof.fill(0);
  await closeRuntimePools();
}
