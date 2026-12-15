import { callRuntimeProcedure } from "../../../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ stay: string }> }) {
  const auth = await requireStaff(request, ["desk", "admin"]);
  if (!auth.ok) return auth.response;

  const { stay } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(stay)) {
    return staffError("INVALID_INPUT", 422, "Invalid stay reference.");
  }

  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.doctorCode !== "string" ||
    !body.doctorCode.trim() ||
    typeof body.time !== "string" ||
    !body.time.trim()
  ) {
    return staffError("INVALID_INPUT", 422, "doctorCode and time are required.");
  }

  try {
    await callRuntimeProcedure(auth.actor.dbRole, "discharge_patient", [
      auth.actor.personCode,
      stay,
      body.doctorCode,
      body.time
    ]);
    return Response.json({ stayReference: stay }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return mapStaffDbError(error);
  }
}
