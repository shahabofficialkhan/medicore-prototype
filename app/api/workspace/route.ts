import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { actorForRole, getWorkspaceStore, type WorkspaceRole } from "@/lib/workspace-store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  const store = getWorkspaceStore();
  const actor = store.actorFromRequest(request);
  if (!actor) return Response.json({ error: { code: "UNAUTHORIZED", message: "Choose a demo workspace role to continue." } }, { status: 401 });
  const section = new URL(request.url).searchParams.get("section") ?? "today";
  const data = store.dashboard(actor, section);
  if (!data) return Response.json({ error: { code: "FORBIDDEN", message: "This demo role cannot access that workspace section." } }, { status: 403 });
  return Response.json({ actor, section, data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return Response.json({ error: { code: "INVALID_INPUT", message: "A JSON body is required." } }, { status: 400 }); }
  const store = getWorkspaceStore();
  if (body.action === "demo_login") {
    const actor = actorForRole(body.role);
    if (!actor) return Response.json({ error: { code: "INVALID_INPUT", message: "Select a listed demo workspace role." } }, { status: 400 });
    const token = store.createSession(actor.role as WorkspaceRole);
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    return Response.json({ role: actor.role, actorId: actor.actorId, demo: true }, { headers: {
      "Set-Cookie": `swcare-demo-session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`,
      "Cache-Control": "no-store"
    } });
  }
  const actor = store.actorFromRequest(request);
  if (!actor) return Response.json({ error: { code: "UNAUTHORIZED", message: "Choose a demo workspace role to continue." } }, { status: 401 });
  if (body.action === "logout") {
    store.clearSession(request);
    return Response.json({ ok: true }, { headers: { "Set-Cookie": "swcare-demo-session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" } });
  }
  let result: { ok: boolean; code?: string; status?: string; published?: number; times?: string[]; id?: string };
  if ((body.action === "check_in" || body.action === "complete") && typeof body.slotId === "string") {
    result = store.recordVisitAction(actor, body.slotId, body.action);
  } else if ((body.action === "approve" || body.action === "request_changes") && typeof body.doctorName === "string") {
    result = store.reviewAffiliation(actor, body.doctorName, body.action);
  } else if (body.action === "add_walkin" && typeof body.patientLabel === "string" && typeof body.department === "string" && typeof body.doctorName === "string") {
    result = store.addWalkIn(actor, { patientLabel: body.patientLabel, department: body.department, doctorName: body.doctorName });
  } else if (body.action === "complete_walkin" && typeof body.id === "string") {
    result = store.recordWalkInAction(actor, body.id, "complete");
  } else if (body.action === "publish_slots" && typeof body.date === "string" && typeof body.start === "string" && typeof body.end === "string" && typeof body.duration === "number") {
    result = store.publishAvailability(actor, { date: body.date, start: body.start, end: body.end, duration: body.duration });
  } else return Response.json({ error: { code: "INVALID_INPUT", message: "The requested workspace action is invalid." } }, { status: 400 });
  if (!result.ok) return Response.json({ error: { code: result.code, message: result.code === "OVERLAP" ? "This range overlaps existing availability for this doctor." : "This action is not available for the current record and role." } }, { status: result.code === "FORBIDDEN" ? 403 : result.code === "NOT_FOUND" ? 404 : 409 });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
