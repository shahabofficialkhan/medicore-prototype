import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { type BookingRequest, getBookingStore } from "../../../lib/booking-store.ts";
import { getPatientStore } from "../../../lib/patient-store.ts";
import {
  getMysqlPatientSession,
  patientSessionTokenFromRequest
} from "../../../lib/mysql-patient-auth.ts";
import { bookMysqlPatientSlot } from "../../../lib/mysql-patient-bookings.ts";

export const runtime = "nodejs";

function isBookingRequest(value: unknown): value is BookingRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Record<string, unknown>;
  if (!["slotId", "requestId", "patientId"].every(
    (key) => typeof request[key] === "string" && request[key].trim().length > 0
  )) return false;
  let validGuest = request.guest === undefined;
  if (request.guest && typeof request.guest === "object") {
    const guest = request.guest as Record<string, unknown>;
    validGuest = typeof guest.name === "string" && guest.name.trim().length >= 2 && guest.name.trim().length <= 100 && typeof guest.contact === "string" && guest.contact.trim().length <= 120 && isContact(guest.contact);
  } else if (request.guest !== undefined) return false;
  const attendee = request.attendee as Record<string, unknown> | undefined;
  const validAttendee = attendee === undefined || (attendee && ["myself", "someone_else"].includes(String(attendee.type)) && typeof attendee.fullName === "string" && attendee.fullName.trim().length >= 2 && attendee.fullName.trim().length <= 100);
  return validGuest && validAttendee;
}

function isContact(value: string) {
  const contact = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || /^(?=(?:.*\d){7,})[+\d][\d\s().-]{6,}$/.test(contact);
}

function isMysqlBookingRequest(value: unknown): value is {
  slotId: string;
  requestId: string;
  statusOnly?: boolean;
} {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const request = value as Record<string, unknown>;
  return typeof request.slotId === "string"
    && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(request.slotId)
    && typeof request.requestId === "string"
    && /^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$/.test(request.requestId)
    && (request.statusOnly === undefined || typeof request.statusOnly === "boolean")
    && request.guest === undefined
    && request.attendee === undefined;
}

function mysqlErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "";
}

async function postMysqlBooking(request: Request, body: unknown): Promise<Response> {
  if (!isMysqlBookingRequest(body)) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "A valid slotId and stable requestId are required. MySQL booking is limited to the signed-in patient." } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const token = patientSessionTokenFromRequest(request);
  if (!token) {
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in with a patient account before booking or retrieving a receipt." } },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const patient = await getMysqlPatientSession(token);
    if (!patient) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "Your patient session is no longer active. Sign in again." } },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const result = await bookMysqlPatientSlot({
      patientCode: patient.id,
      requestId: body.requestId,
      slotId: body.slotId,
      statusOnly: body.statusOnly === true
    });
    if (result.kind === "saved") {
      const booking = result.booking;
      return Response.json(
        {
          slotId: booking.slotId,
          doctorName: booking.doctorName,
          specialty: booking.specialty,
          clinicName: booking.clinicName,
          area: booking.area,
          consultationMode: booking.consultationMode,
          startsAt: booking.startsAt,
          status: booking.status,
          reference: booking.reference,
          attendeeName: booking.attendeeName,
          consultationFeePKR: booking.feePKR
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    if (result.kind === "slot_unavailable") {
      return Response.json(
        { error: { code: "SLOT_UNAVAILABLE", message: "This slot is no longer available. Refresh the choices." } },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (result.kind === "request_conflict") {
      return Response.json(
        { error: { code: "REQUEST_ID_CONFLICT", message: "This request ID was already used for a different booking." } },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }
    return Response.json(
      { error: { code: "BOOKING_NOT_FOUND", message: "No saved booking matches this request." } },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const message = mysqlErrorMessage(error);
    if (message.includes("C10 no active account")) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "Your patient account is no longer active." } },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (message.includes("C07") || message.includes("C08")) {
      return Response.json(
        { error: { code: "BOOKING_NOT_AUTHORIZED", message: "This patient account is not authorized for that booking." } },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error("MySQL patient booking failed.", error);
    return Response.json(
      { error: { code: "BOOKING_UNAVAILABLE", message: "SWCare could not verify the booking. Retry to check its saved status." } },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  const mysqlSelected = process.env.SWCARE_DB_DRIVER === "mysql";
  if (!mysqlSelected) {
    const unavailable = requireSqliteDriver();
    if (unavailable) return unavailable;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "INVALID_INPUT", message: "A JSON body is required." } }, { status: 400 });
  }
  if (mysqlSelected) return postMysqlBooking(request, body);
  if (!isBookingRequest(body)) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "slotId, requestId, patientId, and valid optional guest details are required." } },
      { status: 400 }
    );
  }
  const patient = getPatientStore().actorFromRequest(request);

  const result = getBookingStore().book({
    slotId: body.slotId.trim(),
    requestId: body.requestId.trim(),
    // A signed-in account owns its booking identity; ignore a client-submitted owner ID.
    patientId: patient?.id ?? body.patientId.trim(),
    guest: body.guest ? { name: body.guest.name.trim(), contact: body.guest.contact.trim() } : undefined,
    attendee: body.attendee ? { type: body.attendee.type, fullName: body.attendee.fullName.trim() } : undefined,
    statusOnly: body.statusOnly === true
  });
  if (result.kind === "confirmed") {
    return Response.json(result.booking, { status: result.created ? 201 : 200 });
  }
  if (result.kind === "request_id_conflict") {
    return Response.json(
      { error: { code: "REQUEST_ID_CONFLICT", message: "This request ID was already used for a different slot." } },
      { status: 409 }
    );
  }
  if (result.kind === "not_found") {
    return Response.json({ error: { code: "BOOKING_NOT_FOUND", message: "This booking was not saved. Re-enter guest details to confirm it." } }, { status: 404 });
  }
  return Response.json(
    { error: { code: "SLOT_UNAVAILABLE", message: "This slot is no longer available. Refresh the choices." } },
    { status: 409 }
  );
}
