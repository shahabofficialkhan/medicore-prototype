import { callRuntimeProcedure } from "../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireStaff(request, "doctor");
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.visitCode !== "string" ||
    !body.visitCode.trim() ||
    typeof body.reference !== "string" ||
    !body.reference.trim() ||
    typeof body.complaint !== "string" ||
    !body.complaint.trim()
  ) {
    return staffError("INVALID_INPUT", 422, "visitCode, reference, and complaint are required.");
  }

  try {
    await callRuntimeProcedure("doctor", "start_visit", [
      body.visitCode,
      body.reference,
      auth.actor.personCode,
      body.complaint
    ]);
    return Response.json(
      { visitCode: body.visitCode, reference: body.reference },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return mapStaffDbError(error);
  }
}
