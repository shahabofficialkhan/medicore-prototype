import "server-only";

import { argon2, randomBytes, timingSafeEqual } from "node:crypto";

const proofPrefix = "$argon2id$v=19$m=19456,t=2,p=1$";
const dummyProof = Buffer.from(
  `${proofPrefix}${Buffer.alloc(16).toString("base64").replace(/=+$/, "")}$${Buffer.alloc(32).toString("base64").replace(/=+$/, "")}`,
  "latin1"
);
const maxActiveDerivations = 2;
const maxQueuedDerivations = 8;
let activeDerivations = 0;
const derivationQueue: Array<() => void> = [];

export class PasswordVerificationBusyError extends Error {
  constructor() {
    super("The password verification queue is full.");
    this.name = "PasswordVerificationBusyError";
  }
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2("argon2id", {
      message: Buffer.from(password, "utf8"),
      nonce: salt,
      parallelism: 1,
      tagLength: 32,
      memory: 19_456,
      passes: 2
    }, (error, digest) => {
      if (error) reject(error);
      else resolve(digest);
    });
  });
}

async function withDerivationCapacity<T>(action: () => Promise<T>): Promise<T> {
  if (activeDerivations >= maxActiveDerivations) {
    if (derivationQueue.length >= maxQueuedDerivations) throw new PasswordVerificationBusyError();
    await new Promise<void>((resolve) => derivationQueue.push(resolve));
  } else {
    activeDerivations += 1;
  }

  try {
    return await action();
  } finally {
    const next = derivationQueue.shift();
    if (next) next();
    else activeDerivations -= 1;
  }
}

function encode(value: Buffer): string {
  return value.toString("base64").replace(/=+$/, "");
}

function parseProof(value: unknown): { salt: Buffer; digest: Buffer } | null {
  if (!Buffer.isBuffer(value) || value.length !== 97) return null;
  const text = value.toString("latin1");
  if (!text.startsWith(proofPrefix)) return null;
  const [saltText, digestText, ...extra] = text.slice(proofPrefix.length).split("$");
  if (extra.length || saltText?.length !== 22 || digestText?.length !== 43) return null;

  const salt = Buffer.from(saltText, "base64");
  const digest = Buffer.from(digestText, "base64");
  if (salt.length !== 16 || digest.length !== 32 || encode(salt) !== saltText || encode(digest) !== digestText) {
    return null;
  }
  return { salt, digest };
}

export async function createPasswordProof(password: string): Promise<Buffer> {
  const passwordBytes = Buffer.byteLength(password, "utf8");
  if (passwordBytes < 1 || passwordBytes > 1024) {
    throw new Error("Password must contain between 1 and 1024 UTF-8 bytes.");
  }
  const salt = randomBytes(16);
  const digest = await withDerivationCapacity(() => derive(password, salt));
  return Buffer.from(`${proofPrefix}${encode(salt)}$${encode(digest)}`, "latin1");
}

export async function verifyPasswordProof(password: string, storedProof: unknown): Promise<boolean> {
  if (Buffer.byteLength(password, "utf8") > 1024) return false;
  const proof = parseProof(storedProof);
  const candidate = proof ?? parseProof(dummyProof);
  if (!candidate) throw new Error("The fixed dummy password proof is malformed.");
  const matches = await withDerivationCapacity(() => derive(password, candidate.salt));
  return proof !== null && timingSafeEqual(matches, candidate.digest);
}
