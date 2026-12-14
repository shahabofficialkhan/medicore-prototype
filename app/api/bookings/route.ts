import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { type BookingRequest, getBookingStore } from "../../../lib/booking-store.ts";
import { getPatientStore } from "../../../lib/patient-store.ts";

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

export async function POST(request: Request) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "INVALID_INPUT", message: "A JSON body is required." } }, { status: 400 });
  }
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
