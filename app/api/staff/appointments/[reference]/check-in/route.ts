import { callRuntimeProcedure } from "../../../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ reference: string }> }) {
  const auth = await requireStaff(request, "desk");
  if (!auth.ok) return auth.response;

  const { reference } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(reference)) {
    return staffError("INVALID_INPUT", 422, "Invalid appointment reference.");
  }

  try {
    await callRuntimeProcedure("desk", "check_in", [reference, auth.actor.personCode]);
    return Response.json(
      { reference, outcome: "CONFIRMED", arrivalTime: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return mapStaffDbError(error);
  }
}
