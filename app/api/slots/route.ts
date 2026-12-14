import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { getBookingStore } from "../../../lib/booking-store.ts";
import { listMysqlPatientSlots } from "../../../lib/mysql-patient-bookings.ts";
import { validateMysqlSlotFilters, validateSlotFilters } from "../../../lib/slot-filters.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const mysqlSelected = process.env.SWCARE_DB_DRIVER === "mysql";
  const { searchParams } = new URL(request.url);
  if (mysqlSelected) {
    const validation = validateMysqlSlotFilters(searchParams);
    if (!validation.ok) {
      return Response.json({ error: { code: "INVALID_INPUT", message: validation.error } }, { status: 400 });
    }
    try {
      const result = await listMysqlPatientSlots(validation.filters);
      return Response.json(
        result.truncated ? result : { slots: result.slots },
        { headers: { "Cache-Control": "no-store" } }
      );
    } catch (error) {
      console.error("MySQL patient slot search failed.", error);
      return Response.json(
        { error: { code: "SLOT_SEARCH_UNAVAILABLE", message: "Availability is temporarily unavailable. Try again." } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const validation = validateSlotFilters(searchParams);
  if (!validation.ok) {
    return Response.json({ error: { code: "INVALID_INPUT", message: validation.error } }, { status: 400 });
  }

  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  const slots = getBookingStore().listSlots(validation.filters);
  return Response.json({ slots });
}
