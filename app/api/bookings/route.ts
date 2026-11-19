import { type BookingRequest, getBookingStore } from "@/lib/booking-store";

export const runtime = "nodejs";

function isBookingRequest(value: unknown): value is BookingRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Record<string, unknown>;
  return ["slotId", "requestId", "patientId"].every(
    (key) => typeof request[key] === "string" && request[key].trim().length > 0
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "INVALID_INPUT", message: "A JSON body is required." } }, { status: 400 });
  }
  if (!isBookingRequest(body)) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "slotId, requestId, and fictional patientId are required." } },
      { status: 400 }
    );
  }

  const result = getBookingStore().book({
    slotId: body.slotId.trim(),
    requestId: body.requestId.trim(),
    patientId: body.patientId.trim()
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
  return Response.json(
    { error: { code: "SLOT_UNAVAILABLE", message: "This slot is no longer available. Refresh the choices." } },
    { status: 409 }
  );
}
