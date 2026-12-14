import { requireStaff, toPublicStaffActor } from "../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireStaff(request);
  if (!auth.ok) return auth.response;
  return Response.json(toPublicStaffActor(auth.actor), {
    headers: { "Cache-Control": "no-store" }
  });
}
