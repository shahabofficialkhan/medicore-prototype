import { callRuntimeProcedure } from "../../../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ branch: string }> }) {
  const auth = await requireStaff(request, "desk");
  if (!auth.ok) return auth.response;

  const { branch } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(branch)) {
    return staffError("INVALID_INPUT", 422, "Invalid branch code.");
  }

  const patient = new URL(request.url).searchParams.get("patient")?.trim() || null;
  if (patient !== null && !/^[A-Za-z0-9_-]{1,64}$/.test(patient)) {
    return staffError("INVALID_INPUT", 422, "Invalid patient code.");
  }

  try {
    const sets = await callRuntimeProcedure("desk", "branch_stays", [auth.actor.personCode, branch, patient]);
    return Response.json(
      {
        movements: sets[0] ?? [],
        capacity: sets[1] ?? []
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return mapStaffDbError(error);
  }
}
