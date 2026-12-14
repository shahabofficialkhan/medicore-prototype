import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { getBookingStore } from "../../../lib/booking-store.ts";
import { validateSlotFilters } from "../../../lib/slot-filters.ts";

export const runtime = "nodejs";

export function GET(request: Request) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  const { searchParams } = new URL(request.url);
  const validation = validateSlotFilters(searchParams);
  if (!validation.ok) {
    return Response.json({ error: { code: "INVALID_INPUT", message: validation.error } }, { status: 400 });
  }

  const slots = getBookingStore().listSlots(validation.filters);
  return Response.json({ slots });
}
