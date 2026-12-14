import { loginStaff, staffCookie, staffError, toPublicStaffActor } from "../../../../lib/mysql-staff-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (process.env.SWCARE_DB_DRIVER !== "mysql") return staffError("MYSQL_REQUIRED", 503);
  const body = await request.json().catch(() => null);
  if (typeof body?.login !== "string" || typeof body?.password !== "string") {
    return staffError("INVALID_INPUT", 422);
  }
  const result = await loginStaff(body.login, body.password);
  if (!result) return staffError("INVALID_CREDENTIALS", 401);
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json(toPublicStaffActor(result.actor), {
    headers: {
      "Set-Cookie": `${staffCookie}=${result.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`,
      "Cache-Control": "no-store"
    }
  });
}
