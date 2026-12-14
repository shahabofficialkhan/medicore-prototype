import assert from "node:assert/strict";
import test from "node:test";
import { createPasswordProof } from "../lib/mysql-credentials.ts";
import {
  normalizeDemoPatientDetails,
  normalizeDemoPatientIdentity
} from "../lib/mysql-patient-provisioning.ts";

const proof = Buffer.from(
  "$argon2id$v=19$m=19456,t=2,p=1$" + "A".repeat(21) + "Q$" + "A".repeat(42) + "E",
  "ascii"
);
const identity = {
  login: "Fictional.Patient",
  credentialProof: proof,
  givenName: " Fictional ",
  familyName: " Patient ",
  birthDate: "2000-02-29"
};

test("normalizes fictional identity fields without changing the exact account login", () => {
  assert.deepEqual(normalizeDemoPatientIdentity(identity), {
    login: "Fictional.Patient",
    credentialProof: proof,
    givenName: "Fictional",
    familyName: "Patient",
    birthDate: "2000-02-29",
    gender: null,
    contactEmail: null,
    contactPhone: null,
    street: null,
    city: null,
    postalDetails: null
  });
});

test("rejects malformed logins, names, dates, and non-profile credential proofs", () => {
  for (const input of [
    { ...identity, login: " Fictional.Patient" },
    { ...identity, login: "Fictional.Patient " },
    { ...identity, login: "" },
    { ...identity, givenName: "   " },
    { ...identity, familyName: "x".repeat(256) },
    { ...identity, birthDate: "2001-02-29" },
    { ...identity, birthDate: "0000-01-01" },
    { ...identity, credentialProof: Buffer.of(0) },
    { ...identity, credentialProof: Buffer.from(proof.toString("ascii").replace("m=19456", "m=99999"), "ascii") }
  ]) {
    assert.throws(() => normalizeDemoPatientIdentity(input));
  }
});

test("rejects contact details beyond the logical schema widths", () => {
  assert.throws(() => normalizeDemoPatientIdentity({ ...identity, contactPhone: "1".repeat(41) }));
  assert.throws(() => normalizeDemoPatientIdentity({ ...identity, postalDetails: "x".repeat(256) }));
});

test("accepts a proof created by the application's fixed Argon2id profile", async () => {
  const generatedProof = await createPasswordProof("fictional-provisioning-passphrase");
  try {
    assert.doesNotThrow(() => normalizeDemoPatientIdentity({
      ...normalizeDemoPatientDetails(identity),
      credentialProof: generatedProof
    }));
  } finally {
    generatedProof.fill(0);
  }
});
