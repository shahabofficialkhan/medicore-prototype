import { callRuntimeProcedure } from "../../../../lib/mysql-client.ts";
import { mapStaffDbError, requireStaff, staffError } from "../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireStaff(request, ["desk", "admin"]);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const fields = ["stayReference", "patientCode", "branchCode", "movementCode", "wardCode", "bedNumber", "doctorCode", "time"] as const;
  if (!body || !fields.every((k) => typeof body[k] === "string" && body[k].trim().length > 0)) {
    return staffError(
      "INVALID_INPUT",
      422,
      "stayReference, patientCode, branchCode, movementCode, wardCode, bedNumber, doctorCode, and time are required."
    );
  }
  if (auth.actor.dbRole === "desk" && auth.actor.branchCode !== body.branchCode) {
    return staffError("FORBIDDEN", 403, "Receptionist admission is restricted to assigned branch.");
  }

  try {
    await callRuntimeProcedure(auth.actor.dbRole, "admit_patient", [
      auth.actor.personCode,
      body.stayReference,
      body.patientCode,
      body.branchCode,
      body.movementCode,
      body.wardCode,
      body.bedNumber,
      body.doctorCode,
      body.time
    ]);
    return Response.json({ stayReference: body.stayReference }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return mapStaffDbError(error);
  }
}
