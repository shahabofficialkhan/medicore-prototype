import { callRuntimeProcedure } from "../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireStaff(request);
  if (!auth.ok) return auth.response;
  const { actor } = auth;

  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  const branchParam = url.searchParams.get("branch")?.trim() || null;

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return staffError("INVALID_INPUT", 422, "Query parameter date=YYYY-MM-DD is required.");
  }

  let effectiveBranch: string | null = null;
  if (actor.dbRole === "desk") {
    effectiveBranch = branchParam ?? actor.branchCode;
    if (!effectiveBranch || effectiveBranch !== actor.branchCode) {
      return staffError("FORBIDDEN", 403, "Receptionist queue is restricted to assigned branch.");
    }
  } else if (actor.dbRole === "admin") {
    effectiveBranch = branchParam ?? actor.branchCode;
    if (!effectiveBranch) {
      return staffError("INVALID_INPUT", 422, "Query parameter branch is required for hospital administrator.");
    }
  }

  const start = new Date(`${date}T00:00:00+05:00`);
  if (Number.isNaN(start.getTime())) return staffError("INVALID_INPUT", 422);
  const lo = start.toISOString().slice(0, 19).replace("T", " ");
  const hi = new Date(start.getTime() + 86_400_000).toISOString().slice(0, 19).replace("T", " ");

  try {
    const rows = await callRuntimeProcedure(actor.dbRole, "app_staff_queue", [
      actor.dbRole,
      actor.personCode,
      effectiveBranch,
      lo,
      hi
    ]);
    return Response.json({ appointments: rows[0] ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return mapStaffDbError(error);
  }
}
