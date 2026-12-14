import "server-only";

import { callRuntimeProcedure } from "./mysql-client.ts";
import { listMysqlPatientBookings } from "./mysql-patient-auth.ts";
import { formatUtcMysqlDateTimeIso } from "./mysql-values.ts";
import type { PatientVisit } from "./patient-store.ts";
import type { MysqlSlotFilters } from "./slot-filters.ts";

type MysqlRow = Record<string, unknown>;

export type MysqlPatientSlot = {
  slotId: string;
  doctorId: string;
  doctorName: string;
  specialty: string | null;
  clinicName: string;
  area: string | null;
  city: string | null;
  consultationMode: "ONLINE" | "IN_PERSON";
  locationType: "ONLINE" | "PRACTICE" | "BRANCH";
  locationId: string | null;
  street: string | null;
  hospitalId: string | null;
  hospitalName: string | null;
  branchId: string | null;
  branchName: string | null;
  departmentName: string | null;
  unitId: string | null;
  startsAt: string;
  endsAt: string;
  consultationFeePKR: null;
};

export type MysqlSlotSearch = {
  slots: MysqlPatientSlot[];
  truncated: boolean;
};

export type MysqlPatientBookingResult =
  | { kind: "saved"; booking: PatientVisit }
  | { kind: "slot_unavailable" }
  | { kind: "request_conflict" }
  | { kind: "not_found" };

function firstRow(resultSets: MysqlRow[][]): MysqlRow | undefined {
  return resultSets[0]?.[0];
}

function stringField(row: MysqlRow, name: string): string {
  const value = row[name];
  if (typeof value !== "string") {
    throw new Error(`MySQL scheduling response is missing ${name}.`);
  }
  return value;
}

function nullableStringField(row: MysqlRow, name: string): string | null {
  const value = row[name];
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new Error(`MySQL scheduling response has an invalid ${name}.`);
  }
  return value;
}

function mapMysqlSlot(row: MysqlRow): MysqlPatientSlot {
  const consultationMode = stringField(row, "consultationMode");
  const locationType = stringField(row, "locationType");
  if (consultationMode !== "ONLINE" && consultationMode !== "IN_PERSON") {
    throw new Error("MySQL scheduling response has an invalid consultationMode.");
  }
  if (locationType !== "ONLINE" && locationType !== "PRACTICE" && locationType !== "BRANCH") {
    throw new Error("MySQL scheduling response has an invalid locationType.");
  }
  const city = nullableStringField(row, "city");
  return {
    slotId: stringField(row, "slotId"),
    doctorId: stringField(row, "doctorId"),
    doctorName: stringField(row, "doctorName"),
    specialty: nullableStringField(row, "specialty"),
    clinicName: stringField(row, "locationName"),
    area: city,
    city,
    consultationMode,
    locationType,
    locationId: nullableStringField(row, "locationId"),
    street: nullableStringField(row, "street"),
    hospitalId: nullableStringField(row, "hospitalId"),
    hospitalName: nullableStringField(row, "hospitalName"),
    branchId: nullableStringField(row, "branchId"),
    branchName: nullableStringField(row, "branchName"),
    departmentName: nullableStringField(row, "departmentName"),
    unitId: nullableStringField(row, "unitId"),
    startsAt: formatUtcMysqlDateTimeIso(stringField(row, "startsAt")),
    endsAt: formatUtcMysqlDateTimeIso(stringField(row, "endsAt")),
    consultationFeePKR: null
  };
}

export async function listMysqlPatientSlots(filters: MysqlSlotFilters): Promise<MysqlSlotSearch> {
  const resultSets = await callRuntimeProcedure("patient", "app_patient_open_slots", [
    filters.city ?? null,
    filters.date ?? null,
    filters.after ? `${filters.after}:00` : null,
    filters.doctorName ?? null,
    filters.specialty ?? null,
    filters.mode,
    filters.locationId ?? null
  ]);
  const rows = resultSets[0] ?? [];
  return {
    slots: rows.slice(0, 100).map(mapMysqlSlot),
    truncated: rows.length > 100
  };
}

function errorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "";
}

function isRetryableBookingError(error: unknown): boolean {
  return [
    "ER_DUP_ENTRY",
    "ER_LOCK_DEADLOCK",
    "ER_LOCK_WAIT_TIMEOUT",
    "ECONNRESET",
    "EPIPE",
    "ETIMEDOUT",
    "PROTOCOL_CONNECTION_LOST"
  ].includes(errorCode(error) ?? "");
}

async function savedBooking(patientCode: string, reference: string): Promise<PatientVisit | undefined> {
  const bookings = await listMysqlPatientBookings(patientCode);
  return bookings.find((booking) => booking.reference === reference);
}

function reconcileBooking(
  booking: PatientVisit | undefined,
  slotId: string
): MysqlPatientBookingResult | undefined {
  if (!booking) return undefined;
  return booking.slotId === slotId
    ? { kind: "saved", booking }
    : { kind: "request_conflict" };
}

export async function bookMysqlPatientSlot(input: {
  patientCode: string;
  requestId: string;
  slotId: string;
  statusOnly: boolean;
}): Promise<MysqlPatientBookingResult> {
  const reference = `SW-${input.requestId}`;
  if (reference.length > 64) throw new Error("The generated booking reference is too long.");

  const existing = await savedBooking(input.patientCode, reference);
  const reconciled = reconcileBooking(existing, input.slotId);
  if (reconciled) return reconciled;
  if (input.statusOnly) return { kind: "not_found" };

  const parameters = [reference, input.slotId, input.patientCode, input.patientCode, null] as const;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const resultSets = await callRuntimeProcedure("patient", "book_slot", parameters);
      const row = firstRow(resultSets);
      if (!row || stringField(row, "BOOKING_REFERENCE") !== reference || stringField(row, "SLOT_CODE") !== input.slotId) {
        throw new Error("MySQL book_slot returned a mismatched booking result.");
      }
      const committed = await savedBooking(input.patientCode, reference);
      const committedResult = reconcileBooking(committed, input.slotId);
      if (!committedResult) throw new Error("MySQL did not return the committed patient booking receipt.");
      return committedResult;
    } catch (error) {
      const message = errorMessage(error);
      if (message.includes("SLOT_UNAVAILABLE")) {
        const reconciledSlotConflict = reconcileBooking(
          await savedBooking(input.patientCode, reference),
          input.slotId
        );
        return reconciledSlotConflict ?? { kind: "slot_unavailable" };
      }
      if (message.includes("REFERENCE_CONFLICT")) {
        const conflict = reconcileBooking(await savedBooking(input.patientCode, reference), input.slotId);
        if (conflict) return conflict;
        if (attempt === 0) continue;
        return { kind: "request_conflict" };
      }

      if (!isRetryableBookingError(error)) throw error;
      const reconciledAfterFailure = reconcileBooking(
        await savedBooking(input.patientCode, reference),
        input.slotId
      );
      if (reconciledAfterFailure) return reconciledAfterFailure;
      if (attempt === 1) throw error;
    }
  }
  throw new Error("MySQL booking could not be reconciled.");
}
