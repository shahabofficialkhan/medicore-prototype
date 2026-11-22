import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { BookingStore } from "./booking-store.ts";

export type WorkspaceRole = "doctor" | "hospital_admin" | "reception" | "finance";
export type WorkspaceActor = { role: WorkspaceRole; actorId: string };
export type WorkspaceBooking = {
  slotId: string; doctorName: string; specialty: string; clinicName: string; area: string; startsAt: string;
  reference: string; patientId: string; attendeeName: string; consultationFeePKR: number;
  status: "confirmed" | "checked_in" | "completed" | "cancelled" | "no_show" | "needs_review";
  source: string; activity: string;
};

const hospitalClinic = "Demo Community Hospital";
const doctorName = "Dr. Amina Example";
const campusDoctor = "Dr. Saad Example";
const roleActors: Record<WorkspaceRole, string> = {
  doctor: "doctor-amina", hospital_admin: "hospital-admin-main", reception: "reception-main", finance: "finance-main"
};

function todayPKT() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function timestampPKT(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "00";
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:${value("second")}+05:00`;
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}
function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }

export function actorForRole(role: unknown): WorkspaceActor | null {
  if (typeof role !== "string" || !(role in roleActors)) return null;
  const typed = role as WorkspaceRole;
  return { role: typed, actorId: roleActors[typed] };
}

export class WorkspaceStore {
  private database: DatabaseSync;
  constructor(path = process.env.MEDICORE_DATABASE_PATH ?? `${process.cwd()}/data/medicore-demo.sqlite`) {
    mkdirSync(dirname(path), { recursive: true });
    // The booking store owns schedule and reservation schema initialization.
    const bootstrap = new BookingStore(path);
    bootstrap.close();
    this.database = new DatabaseSync(path);
    this.database.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;");
    this.initialize();
  }
  close() { this.database.close(); }

  private initialize() {
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS workspace_sessions (
        token_hash TEXT PRIMARY KEY, role TEXT NOT NULL, actor_id TEXT NOT NULL, expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS visit_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT, slot_id TEXT NOT NULL,
        actor_id TEXT NOT NULL, actor_role TEXT NOT NULL, action TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS demo_affiliations (
        doctor_name TEXT NOT NULL, campus_id TEXT NOT NULL, status TEXT NOT NULL,
        updated_by TEXT, updated_at TEXT, PRIMARY KEY(doctor_name,campus_id)
      );
      CREATE TABLE IF NOT EXISTS demo_staff (
        id TEXT PRIMARY KEY, campus_id TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL,
        shift TEXT NOT NULL, status TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS demo_ledger (
        id TEXT PRIMARY KEY, campus_id TEXT NOT NULL, kind TEXT NOT NULL, description TEXT NOT NULL,
        amount_pkr INTEGER NOT NULL, status TEXT NOT NULL, slot_id TEXT, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS demo_walk_ins (
        id TEXT PRIMARY KEY, campus_id TEXT NOT NULL, patient_label TEXT NOT NULL, department TEXT NOT NULL,
        doctor_name TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
    `);
    this.database.prepare("INSERT OR IGNORE INTO demo_affiliations (doctor_name,campus_id,status) VALUES (?, 'main-campus', 'approved')").run(campusDoctor);
    this.database.prepare("INSERT OR IGNORE INTO demo_affiliations (doctor_name,campus_id,status) VALUES (?, 'main-campus', 'pending')").run("Dr. Hira Example");
    const staff = this.database.prepare("INSERT OR IGNORE INTO demo_staff VALUES (?, 'main-campus', ?, ?, ?, ?)");
    staff.run("staff-reception-demo", "Ayesha Demo", "Reception", "08:00–16:00", "On shift");
    staff.run("staff-nurse-demo", "Bilal Demo", "Nursing", "09:00–17:00", "On shift");
    this.database.prepare("INSERT OR IGNORE INTO demo_ledger VALUES (?, 'main-campus', ?, ?, ?, ?, NULL, ?)").run("ledger-payroll-demo", "staff_payroll", "Demo staff payroll · November", 85000, "draft", timestampPKT(new Date()));
    this.database.prepare("INSERT OR IGNORE INTO demo_ledger VALUES (?, 'main-campus', ?, ?, ?, ?, NULL, ?)").run("ledger-payout-demo", "consultant_payout", "Demo consultant payout · November", 42000, "review", timestampPKT(new Date()));
    this.database.prepare("INSERT OR IGNORE INTO schema_migrations (id,applied_at) VALUES (?,?)").run("workspace-roles-visits-campus-v1", new Date().toISOString());
  }

  createSession(role: WorkspaceRole) {
    const actor = actorForRole(role)!;
    const token = randomBytes(32).toString("hex");
    this.database.prepare("INSERT INTO workspace_sessions VALUES (?, ?, ?, ?)").run(hash(token), role, actor.actorId, Math.floor(Date.now() / 1000) + 8 * 60 * 60);
    return token;
  }
  actorFromRequest(request: Request): WorkspaceActor | null {
    const token = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith("swcare-demo-session="))?.split("=")[1];
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    return (this.database.prepare("SELECT actor_id AS actorId, role FROM workspace_sessions WHERE token_hash=? AND expires_at>? AND role IN ('doctor','hospital_admin','reception','finance')").get(hash(token), Math.floor(Date.now() / 1000)) as WorkspaceActor | undefined) ?? null;
  }
  clearSession(request: Request) {
    const token = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith("swcare-demo-session="))?.split("=")[1];
    if (token && /^[a-f0-9]{64}$/.test(token)) this.database.prepare("DELETE FROM workspace_sessions WHERE token_hash=?").run(hash(token));
  }

  appointments(actor: WorkspaceActor): WorkspaceBooking[] {
    const sql = `SELECT s.slot_id AS slotId,s.doctor_name AS doctorName,s.specialty,s.clinic_name AS clinicName,
      s.area,s.starts_at AS startsAt,b.reference,b.patient_id AS patientId,
      COALESCE(NULLIF(b.attendee_name,''),b.guest_name,'Demo patient') AS attendeeName,
      b.consultation_fee_pkr AS consultationFeePKR,b.booking_status AS status,b.booking_source AS source,
      COALESCE((SELECT GROUP_CONCAT(action, ' · ') FROM visit_events e WHERE e.slot_id=s.slot_id),'Booking created') AS activity
      FROM bookings b JOIN slots s ON s.slot_id=b.slot_id`;
    const rows = actor.role === "doctor"
      ? this.database.prepare(sql + " WHERE s.doctor_name=? ORDER BY s.starts_at").all(doctorName)
      : actor.role === "hospital_admin" || actor.role === "reception"
        ? this.database.prepare(sql + " WHERE s.clinic_name=? ORDER BY s.starts_at").all(hospitalClinic)
        : [];
    return rows as unknown as WorkspaceBooking[];
  }

  walkIns(actor: WorkspaceActor) {
    if (!["hospital_admin", "reception"].includes(actor.role)) return [];
    return this.database.prepare("SELECT id,patient_label AS patientLabel,department,doctor_name AS doctorName,status,created_at AS createdAt FROM demo_walk_ins WHERE campus_id='main-campus' ORDER BY created_at DESC").all();
  }
  publicRoster() {
    return this.database.prepare("SELECT doctor_name AS doctorName,status FROM demo_affiliations WHERE campus_id='main-campus' AND status='approved' ORDER BY doctor_name").all() as Array<{ doctorName: string; status: string }>;
  }

  dashboard(actor: WorkspaceActor, section: string) {
    const visits = this.appointments(actor);
    const today = todayPKT();
    const upcoming = visits.filter((visit) => visit.startsAt.slice(0, 10) >= today && !["completed", "cancelled", "no_show"].includes(visit.status));
    const completed = visits.filter((visit) => visit.status === "completed");
    if (section === "appointments" || section === "opd" || section === "calendar") return { visits, upcoming, completed, walkIns: section === "opd" ? this.walkIns(actor) : [] };
    if (section === "doctors") {
      if (actor.role !== "hospital_admin") return null;
      return { affiliations: this.database.prepare("SELECT doctor_name AS doctorName,campus_id AS campusId,status FROM demo_affiliations WHERE campus_id='main-campus' ORDER BY status,doctor_name").all() };
    }
    if (section === "staff") {
      if (actor.role !== "hospital_admin") return null;
      return { staff: this.database.prepare("SELECT name,role,shift,status FROM demo_staff WHERE campus_id='main-campus' ORDER BY name").all() };
    }
    if (section === "finance" || section === "transactions") {
      if (actor.role !== "finance" && actor.role !== "doctor" && actor.role !== "hospital_admin") return null;
      const ledger = actor.role === "doctor"
        ? this.database.prepare("SELECT description,amount_pkr AS amountPKR,status,created_at AS createdAt FROM demo_ledger WHERE kind='patient_billing' AND description LIKE ? ORDER BY created_at DESC").all(`%${doctorName}%`)
        : this.database.prepare("SELECT description,amount_pkr AS amountPKR,status,created_at AS createdAt FROM demo_ledger WHERE campus_id='main-campus' ORDER BY created_at DESC").all();
      return { ledger };
    }
    if (section === "reports" || section === "assistant") {
      if (!(["hospital_admin", "finance"].includes(actor.role))) return null;
      const report = this.database.prepare(`SELECT s.doctor_name AS doctorName,s.specialty,COUNT(*) AS completedVisits
        FROM bookings b JOIN slots s ON s.slot_id=b.slot_id
        WHERE s.clinic_name=? AND b.booking_status='completed' GROUP BY s.doctor_name,s.specialty ORDER BY s.doctor_name`).all(hospitalClinic);
      const walkInCompleted = Number((this.database.prepare("SELECT COUNT(*) AS n FROM demo_walk_ins WHERE campus_id='main-campus' AND status='completed'").get() as { n: number }).n);
      return { campus: "main-campus", completedVisits: completed.length + walkInCompleted, bookedVisits: visits.length, byDoctor: report };
    }
    if (section === "availability") {
      if (actor.role !== "doctor") return null;
      const open = this.database.prepare("SELECT slot_id AS slotId,starts_at AS startsAt,clinic_name AS clinicName FROM slots s WHERE doctor_name=? AND starts_at>? AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.slot_id=s.slot_id) ORDER BY starts_at LIMIT 40").all(doctorName, timestampPKT(new Date()));
      return { open, visits, upcoming, completed };
    }
    return { visits, upcoming, completed, pendingApprovals: actor.role === "hospital_admin" ? Number((this.database.prepare("SELECT COUNT(*) n FROM demo_affiliations WHERE campus_id='main-campus' AND status='pending'").get() as { n: number }).n) : 0 };
  }

  recordVisitAction(actor: WorkspaceActor, slotId: string, action: string) {
    const visits = this.appointments(actor);
    const visit = visits.find((item) => item.slotId === slotId);
    if (!visit || !["doctor", "hospital_admin", "reception"].includes(actor.role)) return { ok: false as const, code: "NOT_FOUND" };
    const next = action === "check_in" && visit.status === "confirmed" ? "checked_in"
      : action === "complete" && visit.status === "checked_in" ? "completed" : null;
    if (!next) return { ok: false as const, code: "INVALID_TRANSITION" };
    this.database.exec("BEGIN IMMEDIATE");
    try {
      const changed = this.database.prepare("UPDATE bookings SET booking_status=? WHERE slot_id=? AND booking_status=?").run(next, slotId, visit.status);
      if (!changed.changes) { this.database.exec("ROLLBACK"); return { ok: false as const, code: "CONFLICT" }; }
      this.database.prepare("INSERT INTO visit_events (slot_id,actor_id,actor_role,action,created_at) VALUES (?,?,?,?,?)").run(slotId, actor.actorId, actor.role, action, timestampPKT(new Date()));
      if (next === "completed") this.database.prepare("INSERT OR IGNORE INTO demo_ledger (id,campus_id,kind,description,amount_pkr,status,slot_id,created_at) VALUES (?, ?, 'patient_billing', ?, ?, 'recorded', ?, ?)")
        .run(`billing-${slotId}`, visit.clinicName === hospitalClinic ? "main-campus" : "independent", `Consultation · ${visit.doctorName}`, visit.consultationFeePKR, slotId, timestampPKT(new Date()));
      this.database.exec("COMMIT");
      return { ok: true as const, status: next };
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
  }

  reviewAffiliation(actor: WorkspaceActor, doctor: string, action: string) {
    if (actor.role !== "hospital_admin" || !["approve", "request_changes"].includes(action)) return { ok: false as const, code: "FORBIDDEN" };
    const status = action === "approve" ? "approved" : "changes_requested";
    this.database.exec("BEGIN IMMEDIATE");
    try {
      const result = this.database.prepare("UPDATE demo_affiliations SET status=?,updated_by=?,updated_at=? WHERE doctor_name=? AND campus_id='main-campus' AND status='pending'")
        .run(status, actor.actorId, timestampPKT(new Date()), doctor);
      if (!result.changes) { this.database.exec("ROLLBACK"); return { ok: false as const, code: "NOT_FOUND" }; }
      if (action === "approve" && doctor === "Dr. Hira Example") {
        const today = new Date();
        const dates = Array.from({ length: 8 }, (_, offset) => { const d = new Date(today); d.setDate(d.getDate() + offset); return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); });
        const insert = this.database.prepare("INSERT OR IGNORE INTO slots (slot_id,doctor_name,specialty,specialty_key,clinic_name,area,area_key,starts_at) VALUES (?,?,?,?,?,?,?,?)");
        for (const date of dates) for (const time of ["10:30", "14:00", "17:45"]) {
          insert.run(`slot-${date.replaceAll("-", "")}-hira-campus-${time.replace(":", "")}`, doctor, "Pediatrician", "pediatrician", hospitalClinic, "Johar Town", "johar-town", `${date}T${time}:00+05:00`);
        }
      }
      this.database.exec("COMMIT");
      return { ok: true as const, status };
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
  }

  addWalkIn(actor: WorkspaceActor, input: { patientLabel: string; department: string; doctorName: string }) {
    if (actor.role !== "reception" && actor.role !== "hospital_admin") return { ok: false as const, code: "FORBIDDEN" };
    const clean = [input.patientLabel, input.department, input.doctorName].map((value) => value.trim());
    if (clean.some((value) => value.length < 2 || value.length > 80)) return { ok: false as const, code: "INVALID_INPUT" };
    const id = `walkin-${randomBytes(8).toString("hex")}`;
    const now = timestampPKT(new Date());
    this.database.prepare("INSERT INTO demo_walk_ins VALUES (?, 'main-campus', ?, ?, ?, 'checked_in', ?, ?)").run(id, ...clean, now, now);
    this.database.prepare("INSERT INTO visit_events (slot_id,actor_id,actor_role,action,created_at) VALUES (?,?,?,?,?)").run(id, actor.actorId, actor.role, "walk_in", now);
    return { ok: true as const, id };
  }

  recordWalkInAction(actor: WorkspaceActor, id: string, action: string) {
    if (actor.role !== "reception" && actor.role !== "hospital_admin") return { ok: false as const, code: "FORBIDDEN" };
    if (action !== "complete") return { ok: false as const, code: "INVALID_TRANSITION" };
    const now = timestampPKT(new Date());
    const changed = this.database.prepare("UPDATE demo_walk_ins SET status='completed',updated_at=? WHERE id=? AND campus_id='main-campus' AND status='checked_in'").run(now, id);
    if (!changed.changes) return { ok: false as const, code: "NOT_FOUND" };
    this.database.prepare("INSERT INTO visit_events (slot_id,actor_id,actor_role,action,created_at) VALUES (?,?,?,?,?)").run(id, actor.actorId, actor.role, action, now);
    return { ok: true as const, status: "completed" };
  }

  publishAvailability(actor: WorkspaceActor, input: { date: string; start: string; end: string; duration: number }) {
    if (actor.role !== "doctor") return { ok: false as const, code: "FORBIDDEN" };
    const { date, start, end, duration } = input;
    if (!validDate(date) || date < todayPKT() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end) || ![15, 20, 30, 45, 60].includes(duration)) return { ok: false as const, code: "INVALID_INPUT" };
    const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
    if (toMinutes(end) <= toMinutes(start) || toMinutes(end) - toMinutes(start) > 8 * 60) return { ok: false as const, code: "INVALID_INPUT" };
    const times: string[] = [];
    for (let minute = toMinutes(start); minute + duration <= toMinutes(end); minute += duration) times.push(`${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`);
    if (!times.length) return { ok: false as const, code: "INVALID_INPUT" };
    this.database.exec("BEGIN IMMEDIATE");
    try {
      const existing = this.database.prepare("SELECT starts_at AS startsAt FROM slots WHERE doctor_name=? AND substr(starts_at,1,10)=?").all(doctorName, date) as Array<{ startsAt: string }>;
      const existingMinutes = existing.map((item) => Number(item.startsAt.slice(11, 13)) * 60 + Number(item.startsAt.slice(14, 16)));
      if (times.some((time) => { const min = toMinutes(time); return existingMinutes.some((old) => min < old + 30 && old < min + duration); })) {
        this.database.exec("ROLLBACK"); return { ok: false as const, code: "OVERLAP" };
      }
      const insert = this.database.prepare("INSERT INTO slots (slot_id,doctor_name,specialty,specialty_key,clinic_name,area,area_key,starts_at) VALUES (?,?,?,?,?,?,?,?)");
      for (const time of times) insert.run(`slot-${date.replaceAll("-", "")}-amina-pub-${time.replace(":", "")}`, doctorName, "General Physician", "general-physician", "Example Clinic", "Johar Town", "johar-town", `${date}T${time}:00+05:00`);
      this.database.exec("COMMIT");
      return { ok: true as const, published: times.length, times };
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
  }
}

let workspaceStore: WorkspaceStore | undefined;
export function getWorkspaceStore() {
  workspaceStore ??= new WorkspaceStore(process.env.MEDICORE_DATABASE_PATH ?? `${process.cwd()}/data/medicore-demo.sqlite`);
  return workspaceStore;
}
