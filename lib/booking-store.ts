import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { demoAreas, demoDoctorName, demoProviders, demoSpecialties, findDemoPractice } from "./demo-catalog.ts";

export type SlotFilters = {
  area: string;
  date?: string;
  after?: string;
  doctorName?: string;
  specialty?: string;
};

export type Slot = {
  slotId: string;
  doctorName: string;
  specialty: string;
  clinicName: string;
  area: string;
  startsAt: string;
  consultationFeePKR: number | string | null;
};

export type BookingRequest = {
  slotId: string;
  requestId: string;
  patientId: string;
  guest?: { name: string; contact: string };
  attendee?: { type: "myself" | "someone_else"; fullName: string };
  statusOnly?: boolean;
};

export type Booking = Slot & {
  status: "confirmed" | "checked_in" | "completed" | "cancelled" | "no_show" | "needs_review";
  reference: string;
  attendeeName: string;
  consultationFeePKR: number | string | null;
};

export type BookingResult =
  | { kind: "confirmed"; created: boolean; booking: Booking }
  | { kind: "slot_unavailable" }
  | { kind: "request_id_conflict" }
  | { kind: "not_found" };

type SlotRow = {
  slot_id: string;
  doctor_name: string;
  specialty: string;
  clinic_name: string;
  area: string;
  starts_at: string;
};

type BookingRow = SlotRow & {
  reference: string;
  patient_id: string;
  request_id: string;
  guest_name: string | null;
  guest_contact: string | null;
  attendee_type: "myself" | "someone_else";
  attendee_name: string;
  consultation_fee_pkr: number;
  booking_status: Booking["status"];
};

function toSlot(row: SlotRow): Slot {
  return {
    slotId: row.slot_id,
    doctorName: row.doctor_name,
    specialty: row.specialty,
    clinicName: row.clinic_name,
    area: row.area,
    startsAt: row.starts_at,
    consultationFeePKR: findDemoPractice(row.doctor_name, row.clinic_name)?.feePKR ?? feeForSpecialty(row.specialty)
  };
}

function toBooking(row: BookingRow): Booking {
  return { status: row.booking_status ?? "confirmed", reference: row.reference, attendeeName: row.attendee_name || row.guest_name || "Demo patient", ...toSlot(row), consultationFeePKR: row.consultation_fee_pkr };
}

function pakistanTimestamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:${value("second")}+05:00`;
}

function pakistanDate(date: Date, offsetDays = 0): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  const midnightUtc = Date.UTC(Number(value("year")), Number(value("month")) - 1, Number(value("day")) + offsetDays);
  const calendarDate = new Date(midnightUtc);
  return `${calendarDate.getUTCFullYear()}-${String(calendarDate.getUTCMonth() + 1).padStart(2, "0")}-${String(calendarDate.getUTCDate()).padStart(2, "0")}`;
}

export class BookingStore {
  private readonly database: DatabaseSync;
  private readonly now: () => Date;
  private seededWindowStart?: string;

  constructor(databasePath: string, now: () => Date = () => new Date()) {
    if (databasePath !== ":memory:") {
      mkdirSync(dirname(databasePath), { recursive: true });
    }
    this.database = new DatabaseSync(databasePath);
    this.now = now;
    this.database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    this.initialize();
  }

  close() {
    this.database.close();
  }

  listSlots(filters: SlotFilters): Slot[] {
    this.ensureScheduleWindow();
    const clauses = ["s.area_key = ?", "s.starts_at > ?", "b.slot_id IS NULL"];
    const parameters: string[] = [normalize(filters.area), pakistanTimestamp(this.now())];

    if (filters.date) {
      clauses.push("substr(s.starts_at, 1, 10) = ?");
      parameters.push(filters.date);
    }
    if (filters.after) {
      clauses.push("substr(s.starts_at, 12, 5) >= ?");
      parameters.push(filters.after);
    }
    if (filters.doctorName) {
      clauses.push("lower(s.doctor_name) LIKE ?");
      parameters.push(`%${filters.doctorName.trim().toLowerCase()}%`);
    }
    if (filters.specialty) {
      clauses.push("s.specialty_key = ?");
      parameters.push(normalize(filters.specialty));
    }

    const statement = this.database.prepare(`
      SELECT s.slot_id, s.doctor_name, s.specialty, s.clinic_name, s.area, s.starts_at
      FROM slots s
      LEFT JOIN bookings b ON b.slot_id = s.slot_id
      WHERE ${clauses.join(" AND ")}
      ORDER BY s.starts_at ASC
    `);
    return (statement.all(...parameters) as unknown as SlotRow[]).map(toSlot);
  }

  book(request: BookingRequest): BookingResult {
    this.ensureScheduleWindow();
    this.database.exec("BEGIN IMMEDIATE");
    try {
      const existing = this.findBookingByRequest(request.patientId, request.requestId);
      if (existing) {
        this.database.exec("COMMIT");
        return this.matchesExistingRequest(existing, request)
          ? { kind: "confirmed", created: false, booking: toBooking(existing) }
          : { kind: "request_id_conflict" };
      }
      if (request.statusOnly) {
        this.database.exec("COMMIT");
        return { kind: "not_found" };
      }

      const slot = this.findSlot(request.slotId);
      if (!slot || slot.starts_at <= pakistanTimestamp(this.now()) || this.isReserved(request.slotId)) {
        this.database.exec("COMMIT");
        return { kind: "slot_unavailable" };
      }

      const reference = `MC-DEMO-${String(this.nextBookingNumber()).padStart(4, "0")}`;
      this.database
        .prepare("INSERT INTO bookings (slot_id, patient_id, request_id, reference, guest_name, guest_contact, attendee_type, attendee_name, consultation_fee_pkr) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(request.slotId, request.patientId, request.requestId, reference, request.guest?.name ?? null, request.guest?.contact ?? null,
          request.attendee?.type ?? "myself", request.attendee?.fullName.trim() || request.guest?.name || "Demo patient", toSlot(slot).consultationFeePKR);
      this.database.exec("COMMIT");
      return { kind: "confirmed", created: true, booking: {
        status: "confirmed", reference, attendeeName: request.attendee?.fullName.trim() || request.guest?.name || "Demo patient", ...toSlot(slot)
      } };
    } catch (error) {
      try {
        this.database.exec("ROLLBACK");
      } catch {
        // The transaction may already have been closed before the error.
      }
      throw error;
    }
  }

  private initialize() {
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS slots (
        slot_id TEXT PRIMARY KEY,
        doctor_name TEXT NOT NULL,
        specialty TEXT NOT NULL,
        specialty_key TEXT NOT NULL,
        clinic_name TEXT NOT NULL,
        area TEXT NOT NULL,
        area_key TEXT NOT NULL,
        starts_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS bookings (
        slot_id TEXT PRIMARY KEY REFERENCES slots(slot_id),
        patient_id TEXT NOT NULL,
        request_id TEXT NOT NULL,
        reference TEXT NOT NULL UNIQUE,
        guest_name TEXT,
        guest_contact TEXT,
        attendee_type TEXT NOT NULL DEFAULT 'myself',
        attendee_name TEXT NOT NULL DEFAULT '',
        consultation_fee_pkr INTEGER NOT NULL DEFAULT 2000,
        booking_status TEXT NOT NULL DEFAULT 'confirmed',
        booking_source TEXT NOT NULL DEFAULT 'patient_web',
        UNIQUE(patient_id, request_id)
      );
    `);
    const bookingColumns = this.database.prepare("PRAGMA table_info(bookings)").all() as Array<{ name: string }>;
    if (!bookingColumns.some((column) => column.name === "guest_name")) this.database.exec("ALTER TABLE bookings ADD COLUMN guest_name TEXT");
    if (!bookingColumns.some((column) => column.name === "guest_contact")) this.database.exec("ALTER TABLE bookings ADD COLUMN guest_contact TEXT");
    if (!bookingColumns.some((column) => column.name === "attendee_type")) this.database.exec("ALTER TABLE bookings ADD COLUMN attendee_type TEXT NOT NULL DEFAULT 'myself'");
    if (!bookingColumns.some((column) => column.name === "attendee_name")) this.database.exec("ALTER TABLE bookings ADD COLUMN attendee_name TEXT NOT NULL DEFAULT ''");
    if (!bookingColumns.some((column) => column.name === "consultation_fee_pkr")) this.database.exec("ALTER TABLE bookings ADD COLUMN consultation_fee_pkr INTEGER NOT NULL DEFAULT 2000");
    if (!bookingColumns.some((column) => column.name === "booking_status")) this.database.exec("ALTER TABLE bookings ADD COLUMN booking_status TEXT NOT NULL DEFAULT 'confirmed'");
    if (!bookingColumns.some((column) => column.name === "booking_source")) this.database.exec("ALTER TABLE bookings ADD COLUMN booking_source TEXT NOT NULL DEFAULT 'patient_web'");
    this.database.prepare("INSERT OR IGNORE INTO schema_migrations (id,applied_at) VALUES (?,?)").run("booking-attendee-fee-status-v2", new Date().toISOString());
    this.ensureScheduleWindow();
  }

  private ensureScheduleWindow() {
    const now = this.now();
    const windowStart = pakistanDate(now);
    if (this.seededWindowStart === windowStart) return;

    const seed = this.database.prepare(`
      INSERT OR IGNORE INTO slots (slot_id, doctor_name, specialty, specialty_key, clinic_name, area, area_key, starts_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const dates = Array.from({ length: 8 }, (_, offsetDays) => pakistanDate(now, offsetDays));

    this.database.exec("BEGIN IMMEDIATE");
    try {
      for (const provider of demoProviders) {
        const area = demoAreas.find(({ id }) => id === provider.area)!;
        const specialty = demoSpecialties.find(({ id }) => id === provider.specialty)!;
        for (const date of dates) {
          for (const time of provider.times) {
            const suffix = provider.legacySlotIds?.[time] ?? `${provider.key}-${time.replace(":", "")}`;
            seed.run(
              `slot-${date.replaceAll("-", "")}-${suffix}`, demoDoctorName(provider),
              specialty.label, specialty.id, provider.clinic, area.label, area.id,
              `${date}T${time}:00+05:00`
            );
          }
        }
      }
      this.database.exec("COMMIT");
      this.seededWindowStart = windowStart;
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
  }

  private findBookingByRequest(patientId: string, requestId: string): BookingRow | undefined {
    return this.database
      .prepare(`
        SELECT b.reference, b.patient_id, b.request_id, b.guest_name, b.guest_contact, b.attendee_type, b.attendee_name, b.consultation_fee_pkr, b.booking_status, s.slot_id, s.doctor_name, s.specialty, s.clinic_name, s.area, s.starts_at
        FROM bookings b JOIN slots s ON s.slot_id = b.slot_id
        WHERE b.patient_id = ? AND b.request_id = ?
      `)
      .get(patientId, requestId) as unknown as BookingRow | undefined;
  }

  private findSlot(slotId: string): SlotRow | undefined {
    return this.database
      .prepare("SELECT slot_id, doctor_name, specialty, clinic_name, area, starts_at FROM slots WHERE slot_id = ?")
      .get(slotId) as unknown as SlotRow | undefined;
  }

  private isReserved(slotId: string): boolean {
    return Boolean(this.database.prepare("SELECT 1 FROM bookings WHERE slot_id = ?").get(slotId));
  }

  private nextBookingNumber(): number {
    const row = this.database.prepare("SELECT count(*) AS total FROM bookings").get() as { total: number };
    return row.total + 1;
  }

  private matchesExistingRequest(existing: BookingRow, request: BookingRequest): boolean {
    if (existing.slot_id !== request.slotId) return false;
    // A retry after a page refresh intentionally carries no guest contact details.
    if (request.guest && (existing.guest_name !== request.guest.name || existing.guest_contact !== request.guest.contact)) return false;
    if (request.attendee && (existing.attendee_type !== request.attendee.type || existing.attendee_name !== request.attendee.fullName.trim())) return false;
    return true;
  }
}

function feeForSpecialty(specialty: string) {
  return specialty === "Cardiologist" ? 2500 : specialty === "Dermatologist" ? 2200 : specialty === "Pediatrician" ? 1800 : 1500;
}

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "-");
}

let singleton: BookingStore | undefined;

export function getBookingStore() {
  singleton ??= new BookingStore(process.env.MEDICORE_DATABASE_PATH ?? `${process.cwd()}/data/medicore-demo.sqlite`);
  return singleton;
}
