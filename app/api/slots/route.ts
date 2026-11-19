import { getBookingStore } from "@/lib/booking-store";
import { validateSlotFilters } from "@/lib/slot-filters";

export const runtime = "nodejs";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const validation = validateSlotFilters(searchParams);
  if (!validation.ok) {
    return Response.json({ error: { code: "INVALID_INPUT", message: validation.error } }, { status: 400 });
  }

  const slots = getBookingStore().listSlots(validation.filters);
  return Response.json({ slots });
}
