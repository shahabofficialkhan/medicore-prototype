import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import type { ProfileFields, ProviderKind, ProviderProfile } from "./provider-profile.ts";

type Role = ProviderKind | "admin";
export type ProviderActor = { id: string; role: Role };
type Account = ProviderActor & { password: string };
type ProfileRow = ProfileFields & { id: string; kind: ProviderKind; published: number };
const deriveKey = promisify(scrypt);
export const sessionSeconds = 12 * 60 * 60;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let database: DatabaseSync | undefined;
function db() {
  if (database) return database;
  const path = process.env.MEDICORE_DATABASE_PATH ?? `${process.cwd()}/data/medicore-demo.sqlite`;
  mkdirSync(dirname(path), { recursive: true });
  const connection = new DatabaseSync(path);
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS provider_accounts (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('doctor','hospital'))
    );
    CREATE TABLE IF NOT EXISTS provider_sessions (
      hash TEXT PRIMARY KEY, actor_id TEXT NOT NULL, role TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS provider_profiles (
      id TEXT PRIMARY KEY, owner_id TEXT UNIQUE REFERENCES provider_accounts(id),
      kind TEXT NOT NULL CHECK (kind IN ('doctor','hospital')),
      name TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT '', specialty TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '', theme TEXT NOT NULL DEFAULT 'teal',
      photo TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS published_provider_profiles (
      id TEXT PRIMARY KEY REFERENCES provider_profiles(id),
      kind TEXT NOT NULL CHECK (kind IN ('doctor','hospital')),
      name TEXT NOT NULL, area TEXT NOT NULL, specialty TEXT NOT NULL,
      description TEXT NOT NULL, theme TEXT NOT NULL, photo TEXT NOT NULL,
      published INTEGER NOT NULL CHECK (published = 1)
    );
    CREATE TABLE IF NOT EXISTS provider_ai_limits (
      day TEXT NOT NULL, actor_id TEXT NOT NULL, attempts INTEGER NOT NULL,
      PRIMARY KEY(day, actor_id)
    );
  `);
  database = connection;
  return connection;
}

export function credentials(email: unknown, password: unknown) {
  if (typeof email !== "string" || typeof password !== "string") return null;
  const normalized = email.trim().toLowerCase();
  if (!emailPattern.test(normalized) || normalized.length > 254 || password.length < 12 || password.length > 128) return null;
  return { email: normalized, password };
}

function adminCredentials() {
  return credentials(process.env.MEDICORE_ADMIN_EMAIL, process.env.MEDICORE_ADMIN_PASSWORD);
}

function fingerprint(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function tokenHash(token: string, role: Role) {
  if (role !== "admin") return fingerprint(token);
  const config = adminCredentials();
  return config ? fingerprint(`${token}:${config.email}:${config.password}`) : "";
}

async function passwordKey(password: string, salt: string) {
  return (await deriveKey(password, salt, 64)) as Buffer;
}

export async function registerProvider(email: string, password: string, kind: ProviderKind): Promise<ProviderActor | null> {
  if (email === "admin@medicore.invalid" || email === process.env.MEDICORE_ADMIN_EMAIL?.trim().toLowerCase()) return null;
  const salt = randomBytes(16).toString("hex");
  const hash = (await passwordKey(password, salt)).toString("hex");
  const id = randomUUID();
  const connection = db();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const inserted = connection.prepare("INSERT OR IGNORE INTO provider_accounts VALUES (?, ?, ?, ?)").run(id, email, `${salt}:${hash}`, kind);
    if (!inserted.changes) {
      connection.exec("ROLLBACK");
      return null;
    }
    connection.prepare("INSERT INTO provider_profiles (id, owner_id, kind) VALUES (?, ?, ?)").run(randomUUID(), id, kind);
    connection.exec("COMMIT");
    return { id, role: kind };
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

export async function authenticate(email: string, password: string): Promise<ProviderActor | null> {
  const config = adminCredentials();
  if (config?.email === email) {
    const matches = timingSafeEqual(Buffer.from(fingerprint(config.password)), Buffer.from(fingerprint(password)));
    return matches ? { id: "admin", role: "admin" } : null;
  }
  const account = db().prepare("SELECT id, role, password FROM provider_accounts WHERE email = ?").get(email) as Account | undefined;
  const [salt, hash] = account?.password.split(":") ?? ["0".repeat(32), "0".repeat(128)];
  const candidate = await passwordKey(password, salt);
  return timingSafeEqual(candidate, Buffer.from(hash, "hex")) && account ? { id: account.id, role: account.role } : null;
}

export function startProviderSession(actor: ProviderActor) {
  const token = randomBytes(32).toString("hex");
  const now = Math.floor(Date.now() / 1000);
  const connection = db();
  connection.prepare("DELETE FROM provider_sessions WHERE expires <= ?").run(now);
  connection.prepare("INSERT INTO provider_sessions VALUES (?, ?, ?, ?)").run(tokenHash(token, actor.role), actor.id, actor.role, now + sessionSeconds);
  return token;
}

export function getProviderActor(token: string | undefined): ProviderActor | null {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return (db().prepare("SELECT actor_id AS id, role FROM provider_sessions WHERE hash IN (?, ?) AND expires > ?")
    .get(tokenHash(token, "doctor"), tokenHash(token, "admin"), Math.floor(Date.now() / 1000)) as ProviderActor | undefined) ?? null;
}

export function endProviderSession(token: string | undefined) {
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    db().prepare("DELETE FROM provider_sessions WHERE hash IN (?, ?)").run(tokenHash(token, "doctor"), tokenHash(token, "admin"));
  }
}

function toProfile(row: ProfileRow): ProviderProfile {
  return { ...row, published: Boolean(row.published) };
}

const fields = "id, kind, name, area, specialty, description, theme, photo, published";

export function dashboardProfiles(actor: ProviderActor) {
  const query = "SELECT " + fields + " FROM provider_profiles";
  const connection = db();
  const rows = actor.role === "admin"
    ? connection.prepare(query + " ORDER BY rowid DESC").all()
    : connection.prepare(query + " WHERE owner_id = ?").all(actor.id);
  return (rows as ProfileRow[]).map(toProfile);
}

export function createAdminDraft(kind: ProviderKind) {
  const id = randomUUID();
  db().prepare("INSERT INTO provider_profiles (id, kind) VALUES (?, ?)").run(id, kind);
  return id;
}

export function saveProviderProfile(actor: ProviderActor, id: string, profile: ProfileFields, publish: boolean) {
  const connection = db();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const result = connection.prepare(`
      UPDATE provider_profiles SET name = ?, area = ?, specialty = ?, description = ?, theme = ?, photo = ?,
        published = CASE WHEN ? THEN 1 ELSE published END
      WHERE id = ? AND (owner_id = ? OR ? = 'admin')
    `).run(profile.name, profile.area, profile.specialty, profile.description, profile.theme, profile.photo,
      Number(actor.role === "admin" && publish), id, actor.id, actor.role);
    if (actor.role === "admin" && publish && result.changes) {
      connection.prepare("INSERT OR REPLACE INTO published_provider_profiles (" + fields +
        ") SELECT " + fields + " FROM provider_profiles WHERE id = ?").run(id);
    }
    connection.exec("COMMIT");
    return result.changes > 0;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

export function listPublishedProfiles(kind: ProviderKind) {
  return db().prepare("SELECT id, name, area, specialty FROM published_provider_profiles WHERE kind = ? ORDER BY name, id")
    .all(kind) as Pick<ProviderProfile, "id" | "name" | "area" | "specialty">[];
}

export function getPublishedProfile(id: string) {
  const row = db().prepare("SELECT " + fields + " FROM published_provider_profiles WHERE id = ?").get(id) as ProfileRow | undefined;
  return row ? toProfile(row) : null;
}

export function takeDraftCredit(actor: ProviderActor) {
  const day = new Date().toISOString().slice(0, 10);
  const connection = db();
  connection.exec("BEGIN IMMEDIATE");
  try {
    connection.prepare("DELETE FROM provider_ai_limits WHERE day < ?").run(day);
    const count = connection.prepare(
      "SELECT COALESCE(SUM(attempts), 0) AS total, COALESCE(MAX(CASE WHEN actor_id = ? THEN attempts END), 0) AS personal FROM provider_ai_limits WHERE day = ?"
    ).get(actor.id, day) as { total: number; personal: number };
    const allowed = count.total < 40 && count.personal < 5;
    if (allowed) {
      connection.prepare(`
        INSERT INTO provider_ai_limits VALUES (?, ?, 1)
        ON CONFLICT(day, actor_id) DO UPDATE SET attempts = attempts + 1
      `).run(day, actor.id);
    }
    connection.exec("COMMIT");
    return allowed;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}
