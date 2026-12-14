import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { getPatientStore } from "../../../lib/patient-store.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  const store = getPatientStore(); const actor = store.actorFromRequest(request);
  if (!actor) return Response.json({ signedIn: false }, { headers: { "Cache-Control": "no-store" } });
  return Response.json({ signedIn: true, profile: actor, visits: store.visits(actor.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return Response.json({ error: { code: "INVALID_INPUT", message: "A JSON body is required." } }, { status: 400 }); }
  const store = getPatientStore();
  if (body.action === "logout") { store.clearSession(request); return Response.json({ signedIn: false }, { headers: { "Set-Cookie": "swcare-patient-session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" } }); }
  let profile;
  if (body.action === "register" && typeof body.name === "string" && typeof body.email === "string" && typeof body.contact === "string" && typeof body.password === "string" && typeof body.dateOfBirth === "string" && typeof body.sex === "string") profile = await store.register({ name: body.name,email: body.email,contact: body.contact,password: body.password,dateOfBirth: body.dateOfBirth,sex: body.sex });
  else if (body.action === "login" && typeof body.email === "string" && typeof body.password === "string") profile = await store.authenticate(body.email,body.password);
  else return Response.json({ error: { code: "INVALID_INPUT", message: "Enter the requested account details." } }, { status: 400 });
  if (!profile) return Response.json({ error: { code: body.action === "register" ? "INVALID_INPUT" : "UNAUTHORIZED", message: body.action === "register" ? "Check the name, email, password (at least 4 characters), date of birth, sex, and phone number." : "Email or password did not match." } }, { status: body.action === "register" ? 400 : 401 });
  const token = store.createSession(profile.id); const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json({ signedIn: true, profile }, { headers: { "Set-Cookie": `swcare-patient-session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`, "Cache-Control": "no-store" } });
}
