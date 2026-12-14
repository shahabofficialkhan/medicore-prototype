import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import { BookingStore } from "./booking-store.ts";

const deriveKey = promisify(scrypt);
export type PatientActor = { id: string; name: string; email: string | null; contact: string | null; dateOfBirth: string | null; sex: string | null };
export type PatientVisit = { slotId: string; doctorName: string; specialty: string | null; clinicName: string; area: string | null; consultationMode?: "ONLINE" | "IN_PERSON"; startsAt: string; reference: string; attendeeName: string; feePKR: number | string | null; status: string };
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export class PatientStore {
  private database: DatabaseSync;
  constructor(path = process.env.MEDICORE_DATABASE_PATH ?? `${process.cwd()}/data/medicore-demo.sqlite`) {
    mkdirSync(dirname(path), { recursive: true });
    const bootstrap = new BookingStore(path); bootstrap.close();
    this.database = new DatabaseSync(path);
    this.database.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;");
    this.database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS patient_accounts (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,contact TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS patient_sessions (token_hash TEXT PRIMARY KEY,patient_id TEXT NOT NULL REFERENCES patient_accounts(id),expires_at INTEGER NOT NULL);`);
    this.database.exec("CREATE TABLE IF NOT EXISTS patient_demographics (patient_id TEXT PRIMARY KEY REFERENCES patient_accounts(id), date_of_birth TEXT NOT NULL, sex TEXT NOT NULL CHECK (sex IN ('male', 'female')))");
    this.database.prepare("INSERT OR IGNORE INTO schema_migrations (id,applied_at) VALUES (?,?)").run("patient-accounts-private-sessions-v1", new Date().toISOString());
  }
  close() { this.database.close(); }
  async register(input: { name: string; email: string; contact: string; password: string; dateOfBirth: string; sex: string }) {
    const { dateOfBirth, sex } = input;
    const birth = new Date(dateOfBirth);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", dateStyle: "short" }).format(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || !Number.isFinite(birth.getTime()) || birth.toISOString().slice(0, 10) !== dateOfBirth || dateOfBirth > today || dateOfBirth.startsWith("0000") || (sex !== "male" && sex !== "female")) return null;
    const name = input.name.trim(); const email = input.email.trim().toLowerCase(); const contact = input.contact.trim();
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !contact || contact.length > 120 || input.password.length < 4 || input.password.length > 128) return null;
    const id = `patient-${randomUUID()}`; const salt = randomBytes(16).toString("hex"); const derived = await deriveKey(input.password, salt, 64) as Buffer;
    this.database.exec("BEGIN IMMEDIATE");
    try { this.database.prepare("INSERT INTO patient_accounts VALUES (?,?,?,?,?,?)").run(id,email,name,contact,`${salt}:${derived.toString("hex")}`,new Date().toISOString()); }
    catch { this.database.exec("ROLLBACK"); return null; }
    try {
      this.database.prepare("INSERT INTO patient_demographics VALUES (?, ?, ?)").run(id, dateOfBirth, sex);
      this.database.exec("COMMIT");
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
    return { id,name,email,contact,dateOfBirth,sex };
  }
  async authenticate(email: string, password: string): Promise<PatientActor | null> {
    const normalized=email.trim().toLowerCase();
    const account=this.database.prepare("SELECT a.id,a.name,a.email,a.contact,a.password_hash,d.date_of_birth AS dateOfBirth,d.sex FROM patient_accounts a LEFT JOIN patient_demographics d ON d.patient_id=a.id WHERE a.email=?").get(normalized) as (PatientActor & {password_hash:string})|undefined;
    const [salt,expected]=account?.password_hash.split(":")??["0".repeat(32),"0".repeat(128)];
    const actual=await deriveKey(password,salt,64) as Buffer;
    if(!account || !timingSafeEqual(actual,Buffer.from(expected,"hex"))) return null;
    return {id:account.id,name:account.name,email:account.email,contact:account.contact,dateOfBirth:account.dateOfBirth,sex:account.sex};
  }
  createSession(patientId: string) { const token=randomBytes(32).toString("hex"); this.database.prepare("INSERT INTO patient_sessions VALUES (?,?,?)").run(digest(token),patientId,Math.floor(Date.now()/1000)+8*60*60); return token; }
  actorFromRequest(request: Request): PatientActor | null {
    const token=request.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("swcare-patient-session="))?.split("=")[1];
    if(!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    return (this.database.prepare("SELECT a.id,a.name,a.email,a.contact,d.date_of_birth AS dateOfBirth,d.sex FROM patient_sessions s JOIN patient_accounts a ON a.id=s.patient_id LEFT JOIN patient_demographics d ON d.patient_id=a.id WHERE s.token_hash=? AND s.expires_at>?").get(digest(token),Math.floor(Date.now()/1000)) as PatientActor|undefined)??null;
  }
  clearSession(request: Request) { const token=request.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("swcare-patient-session="))?.split("=")[1]; if(token&&/^[a-f0-9]{64}$/.test(token))this.database.prepare("DELETE FROM patient_sessions WHERE token_hash=?").run(digest(token)); }
  visits(patientId: string): PatientVisit[] {
    return this.database.prepare(`SELECT s.slot_id AS slotId,s.doctor_name AS doctorName,s.specialty,s.clinic_name AS clinicName,s.area,s.starts_at AS startsAt,b.reference,COALESCE(NULLIF(b.attendee_name,''),b.guest_name,'Demo patient') AS attendeeName,b.consultation_fee_pkr AS feePKR,b.booking_status AS status FROM bookings b JOIN slots s ON s.slot_id=b.slot_id WHERE b.patient_id=? ORDER BY s.starts_at DESC`).all(patientId) as unknown as PatientVisit[];
  }
}
let singleton: PatientStore | undefined;
export function getPatientStore(){ singleton??=new PatientStore(); return singleton; }
