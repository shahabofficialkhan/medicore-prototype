import { callRuntimeProcedure } from "../../../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ visitCode: string }> }) {
  const auth = await requireStaff(request, "doctor");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  if (typeof body?.plan !== "string" || !body.plan.trim()) {
    return staffError("INVALID_INPUT", 422, "plan is required.");
  }

  const { visitCode } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(visitCode)) {
    return staffError("INVALID_INPUT", 422, "Invalid visitCode.");
  }

  try {
    await callRuntimeProcedure("doctor", "complete_visit", [visitCode, auth.actor.personCode, body.plan]);
    return Response.json(
      { visitCode, outcome: "COMPLETED", releaseState: "PRIVATE" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return mapStaffDbError(error);
  }
}
