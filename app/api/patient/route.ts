import { getPatientStore } from "@/lib/patient-store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const store = getPatientStore(); const actor = store.actorFromRequest(request);
  if (!actor) return Response.json({ signedIn: false }, { headers: { "Cache-Control": "no-store" } });
  return Response.json({ signedIn: true, profile: { id: actor.id, name: actor.name, email: actor.email, contact: actor.contact }, visits: store.visits(actor.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return Response.json({ error: { code: "INVALID_INPUT", message: "A JSON body is required." } }, { status: 400 }); }
  const store = getPatientStore();
  if (body.action === "logout") { store.clearSession(request); return Response.json({ signedIn: false }, { headers: { "Set-Cookie": "swcare-patient-session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" } }); }
  let profile;
  if (body.action === "register" && typeof body.name === "string" && typeof body.email === "string" && typeof body.contact === "string" && typeof body.password === "string") profile = await store.register({ name: body.name,email: body.email,contact: body.contact,password: body.password });
  else if (body.action === "login" && typeof body.email === "string" && typeof body.password === "string") profile = await store.authenticate(body.email,body.password);
  else return Response.json({ error: { code: "INVALID_INPUT", message: "Enter the requested account details." } }, { status: 400 });
  if (!profile) return Response.json({ error: { code: body.action === "register" ? "INVALID_INPUT" : "UNAUTHORIZED", message: body.action === "register" ? "Check the name, email and password (at least 12 characters)." : "Email or password did not match." } }, { status: body.action === "register" ? 400 : 401 });
  const token = store.createSession(profile.id); const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json({ signedIn: true, profile }, { headers: { "Set-Cookie": `swcare-patient-session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`, "Cache-Control": "no-store" } });
}
