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

  try {
    const sets = await callRuntimeProcedure("desk", "branch_beds", [auth.actor.personCode, branch]);
    const rows = (sets[0] ?? []) as Array<{
      WARD_CODE: string;
      WARD_TYPE: "GENERAL" | "ICU";
      BED_NUMBER: string;
      AVAILABLE: number | string;
    }>;
    const beds = rows.map((row) => ({
      wardCode: row.WARD_CODE,
      wardType: row.WARD_TYPE,
      bedNumber: row.BED_NUMBER,
      available: row.AVAILABLE === 1 || row.AVAILABLE === "1"
    }));
    return Response.json({ beds }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return mapStaffDbError(error);
  }
}
