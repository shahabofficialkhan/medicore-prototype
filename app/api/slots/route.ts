import { getBookingStore } from "@/lib/booking-store";

export const runtime = "nodejs";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const area = searchParams.get("area")?.trim();
  if (!area) {
    return Response.json({ error: { code: "INVALID_INPUT", message: "An area is required." } }, { status: 400 });
  }

  const date = searchParams.get("date") ?? undefined;
  const after = searchParams.get("after") ?? undefined;
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: { code: "INVALID_INPUT", message: "date must use YYYY-MM-DD." } }, { status: 400 });
  }
  if (after && !/^\d{2}:\d{2}$/.test(after)) {
    return Response.json({ error: { code: "INVALID_INPUT", message: "after must use HH:MM." } }, { status: 400 });
  }

  const slots = getBookingStore().listSlots({
    area,
    date,
    after,
    doctorName: searchParams.get("doctorName") ?? undefined,
    specialty: searchParams.get("specialty") ?? undefined
  });
  return Response.json({ slots });
}
