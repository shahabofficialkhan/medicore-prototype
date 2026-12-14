import { argon2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import assert from 'node:assert/strict';

const derive = (message, nonce) => argon2Sync('argon2id', {
  message, nonce, parallelism: 1, tagLength: 32, memory: 19456, passes: 2,
});
const encode = b => b.toString('base64').replace(/=+$/, '');
const secret = randomBytes(32);
const salt = randomBytes(16);
const prefix = '$argon2id$v=19$m=19456,t=2,p=1$';
const proof = prefix + encode(salt) + '$' + encode(derive(secret, salt));
const [, , , , nonce, digest] = proof.split('$');
const verify = message => timingSafeEqual(derive(message, Buffer.from(nonce, 'base64')), Buffer.from(digest, 'base64'));
assert(verify(secret));
assert(!verify(randomBytes(32)));
assert(Buffer.byteLength(proof) <= 512);
console.log('PASS Argon2id synthetic match and mismatch, encoded bytes', Buffer.byteLength(proof));
