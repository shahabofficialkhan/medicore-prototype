import { argon2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import assert from 'node:assert/strict';

const derive = (message, nonce) => argon2Sync('argon2id', {
  message, nonce, parallelism: 1, tagLength: 32, memory: 19456, passes: 2,
});
const encode = b => b.toString('base64').replace(/=+$/, '');
const prefix = '$argon2id$v=19$m=19456,t=2,p=1$';
// Strict fixed profile. Never feed parameters from untrusted input to the KDF.
export function verifyProof(message, stored) {
  if (!Buffer.isBuffer(stored) || stored.length !== 97) return false;
  const value = stored.toString('latin1');
  if (!value.startsWith(prefix)) return false;
  const [nonce, digest, ...extra] = value.slice(prefix.length).split('$');
  if (extra.length || nonce.length !== 22 || digest?.length !== 43) return false;
  const saltBytes = Buffer.from(nonce, 'base64');
  const expected = Buffer.from(digest, 'base64');
  if (encode(saltBytes) !== nonce || encode(expected) !== digest) return false;
  return timingSafeEqual(derive(message, saltBytes), expected);
}

if (import.meta.main) {
  const secret = randomBytes(32);
  const salt = randomBytes(16);
  const proof = prefix + encode(salt) + '$' + encode(derive(secret, salt));
  assert(verifyProof(secret, Buffer.from(proof)));
  assert(!verifyProof(randomBytes(32), Buffer.from(proof)));
  for (const invalid of [null, Buffer.of(0), Buffer.alloc(0), Buffer.alloc(97),
    Buffer.from(proof.replace('19456', '99999')), Buffer.from(proof.slice(0, -1) + '!')]) {
    assert(!verifyProof(secret, invalid));
  }
  console.log('PASS Argon2id match, mismatch, seed sentinel and malformed proofs, bytes', Buffer.byteLength(proof));
}
