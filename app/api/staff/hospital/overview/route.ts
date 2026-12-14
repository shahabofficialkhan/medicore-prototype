import { callRuntimeProcedure } from "../../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireStaff(request, "admin");
  if (!auth.ok) return auth.response;
  if (!auth.actor.hospitalCode) {
    return staffError("FORBIDDEN", 403, "Hospital administrator scope is required.");
  }

  const date = new URL(request.url).searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return staffError("INVALID_INPUT", 422, "Query parameter date=YYYY-MM-DD is required.");
  }

  const t = new Date(`${date}T00:00:00+05:00`);
  if (Number.isNaN(t.getTime())) return staffError("INVALID_INPUT", 422);
  const format = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");

  try {
    const rows = await callRuntimeProcedure("admin", "hospital_overview", [
      auth.actor.personCode,
      auth.actor.hospitalCode,
      format(t),
      format(new Date(t.getTime() + 86_400_000))
    ]);
    const row = (rows[0]?.[0] ?? {}) as Record<string, unknown>;
    return Response.json(
      {
        branches: row.BRANCHES ?? 0,
        departments: row.DEPARTMENTS ?? 0,
        patients: row.PATIENTS ?? 0,
        currentDoctors: row.CURRENT_DOCTORS ?? 0,
        pendingAffiliations: row.PENDING_AFFILIATIONS ?? 0,
        bookingRecords: row.ALL_BOOKING_RECORDS ?? 0,
        completions: row.COMPLETIONS ?? 0,
        waiting: row.WAITING ?? 0
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return mapStaffDbError(error);
  }
}
