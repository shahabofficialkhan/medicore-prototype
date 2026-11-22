import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import { BookingStore } from "./booking-store.ts";

const deriveKey = promisify(scrypt);
export type PatientActor = { id: string; name: string; email: string; contact: string };
export type PatientVisit = { slotId: string; doctorName: string; specialty: string; clinicName: string; area: string; startsAt: string; reference: string; attendeeName: string; feePKR: number; status: string };
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export class PatientStore {
  private database: DatabaseSync;
  constructor(path = process.env.MEDICORE_DATABASE_PATH ?? `${process.cwd()}/data/medicore-demo.sqlite`) {
    mkdirSync(dirname(path), { recursive: true });
    const bootstrap = new BookingStore(path); bootstrap.close();
    this.database = new DatabaseSync(path);
    this.database.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;");
    this.database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS patient_accounts (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,contact TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS patient_sessions (token_hash TEXT PRIMARY KEY,patient_id TEXT NOT NULL REFERENCES patient_accounts(id),expires_at INTEGER NOT NULL);`);
    this.database.prepare("INSERT OR IGNORE INTO schema_migrations (id,applied_at) VALUES (?,?)").run("patient-accounts-private-sessions-v1", new Date().toISOString());
  }
  close() { this.database.close(); }
  async register(input: { name: string; email: string; contact: string; password: string }) {
    const name = input.name.trim(); const email = input.email.trim().toLowerCase(); const contact = input.contact.trim();
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || contact.length > 120 || input.password.length < 12 || input.password.length > 128) return null;
    const id = `patient-${randomUUID()}`; const salt = randomBytes(16).toString("hex"); const derived = await deriveKey(input.password, salt, 64) as Buffer;
    try { this.database.prepare("INSERT INTO patient_accounts VALUES (?,?,?,?,?,?)").run(id,email,name,contact,`${salt}:${derived.toString("hex")}`,new Date().toISOString()); }
    catch { return null; }
    return { id,name,email,contact };
  }
  async authenticate(email: string, password: string): Promise<PatientActor | null> {
    const normalized=email.trim().toLowerCase();
    const account=this.database.prepare("SELECT id,name,email,contact,password_hash FROM patient_accounts WHERE email=?").get(normalized) as (PatientActor & {password_hash:string})|undefined;
    const [salt,expected]=account?.password_hash.split(":")??["0".repeat(32),"0".repeat(128)];
    const actual=await deriveKey(password,salt,64) as Buffer;
    if(!account || !timingSafeEqual(actual,Buffer.from(expected,"hex"))) return null;
    return {id:account.id,name:account.name,email:account.email,contact:account.contact};
  }
  createSession(patientId: string) { const token=randomBytes(32).toString("hex"); this.database.prepare("INSERT INTO patient_sessions VALUES (?,?,?)").run(digest(token),patientId,Math.floor(Date.now()/1000)+8*60*60); return token; }
  actorFromRequest(request: Request): PatientActor | null {
    const token=request.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("swcare-patient-session="))?.split("=")[1];
    if(!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    return (this.database.prepare("SELECT a.id,a.name,a.email,a.contact FROM patient_sessions s JOIN patient_accounts a ON a.id=s.patient_id WHERE s.token_hash=? AND s.expires_at>?").get(digest(token),Math.floor(Date.now()/1000)) as PatientActor|undefined)??null;
  }
  clearSession(request: Request) { const token=request.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("swcare-patient-session="))?.split("=")[1]; if(token&&/^[a-f0-9]{64}$/.test(token))this.database.prepare("DELETE FROM patient_sessions WHERE token_hash=?").run(digest(token)); }
  visits(patientId: string): PatientVisit[] {
    return this.database.prepare(`SELECT s.slot_id AS slotId,s.doctor_name AS doctorName,s.specialty,s.clinic_name AS clinicName,s.area,s.starts_at AS startsAt,b.reference,COALESCE(NULLIF(b.attendee_name,''),b.guest_name,'Demo patient') AS attendeeName,b.consultation_fee_pkr AS feePKR,b.booking_status AS status FROM bookings b JOIN slots s ON s.slot_id=b.slot_id WHERE b.patient_id=? ORDER BY s.starts_at DESC`).all(patientId) as unknown as PatientVisit[];
  }
}
let singleton: PatientStore | undefined;
export function getPatientStore(){ singleton??=new PatientStore(); return singleton; }
