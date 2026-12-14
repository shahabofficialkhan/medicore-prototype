import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import {
  createPasswordProof,
  PasswordVerificationBusyError,
  verifyPasswordProof
} from "../lib/mysql-credentials.ts";

test("verifies the fixed Argon2id proof and rejects malformed or sentinel credentials", async () => {
  const password = randomBytes(32).toString("base64url");
  const proof = await createPasswordProof(password);

  assert.equal(proof.length, 97);
  assert.equal(await verifyPasswordProof(password, proof), true);
  assert.equal(await verifyPasswordProof(`${password}!`, proof), false);

  for (const invalid of [
    Buffer.of(0),
    Buffer.alloc(0),
    Buffer.alloc(97),
    Buffer.from(proof.toString("latin1").replace("m=19456", "m=99999"), "latin1"),
    Buffer.from(proof.subarray(0, -1))
  ]) {
    assert.equal(await verifyPasswordProof(password, invalid), false);
  }
  await assert.rejects(() => createPasswordProof(""), /between 1 and 1024 UTF-8 bytes/);
});

test("bounds concurrent password derivations and rejects excess queued checks", async () => {
  const checks = Array.from({ length: 11 }, () => verifyPasswordProof("fictional", Buffer.of(0)));
  await assert.rejects(checks[10], PasswordVerificationBusyError);
  await Promise.all(checks.slice(0, 10));
});
