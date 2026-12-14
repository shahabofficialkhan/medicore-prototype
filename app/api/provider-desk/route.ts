import { NextRequest, NextResponse } from "next/server";
import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { draftProviderProfile } from "@/lib/provider-drafting";
import { isProviderKind, profileThemes, readDraft } from "@/lib/provider-profile";
import {
  authenticate, createAdminDraft, credentials, dashboardProfiles, endProviderSession,
  getProviderActor, registerProvider, saveProviderProfile, sessionSeconds, startProviderSession, takeDraftCredit
} from "@/lib/provider-store";

export const runtime = "nodejs";
const cookieName = "medicore_provider_session";
const maxBodyBytes = 1_100_000;

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function fail(message: string, status: number) {
  return reply({ error: message }, status);
}

function tokenFrom(request: NextRequest) {
  return request.cookies.get(cookieName)?.value;
}

function sessionCookie(response: NextResponse, request: NextRequest, token: string) {
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: token ? sessionSeconds : 0
  });
  return response;
}

function validPhoto(value: unknown): value is string {
  if (value === "") return true;
  if (typeof value !== "string" || value.length > 1_050_000) return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > 768 * 1024 || bytes.toString("base64") !== match[2]) return false;
  if (match[1] === "jpeg") return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  if (match[1] === "png") return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

async function readBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
    const parsed: unknown = JSON.parse(Buffer.concat(parts).toString("utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export function GET(request: NextRequest) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  const actor = getProviderActor(tokenFrom(request));
  return actor ? reply({ role: actor.role, profiles: dashboardProfiles(actor) }) : reply({ role: null, profiles: [] });
}

export async function POST(request: NextRequest) {
  const unavailable = requireSqliteDriver();
  if (unavailable) return unavailable;

  if (request.headers.get("sec-fetch-site") === "cross-site") return fail("Use the provider desk to make this request.", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return fail("Send a JSON request.", 415);
  }
  const body = await readBody(request);
  if (!body) return fail("Invalid request or payload too large.", 400);

  const token = tokenFrom(request);
  if (body.action === "logout") {
    endProviderSession(token);
    return sessionCookie(reply({ role: null, profiles: [] }), request, "");
  }
  if (body.action === "register" || body.action === "login") {
    const login = credentials(body.email, body.password);
    if (!login) return fail("Enter a valid email and a password of 12 to 128 characters.", 400);
    const registering = body.action === "register";
    if (registering && !isProviderKind(body.kind)) return fail("Choose doctor or hospital.", 400);
    const actor = registering && isProviderKind(body.kind)
      ? await registerProvider(login.email, login.password, body.kind)
      : await authenticate(login.email, login.password);
    if (!actor) return registering ? fail("Unable to create an account with that email.", 409) : fail("Email or password is incorrect.", 401);
    endProviderSession(token);
    return sessionCookie(reply({ role: actor.role, profiles: dashboardProfiles(actor) }, registering ? 201 : 200), request, startProviderSession(actor));
  }

  const actor = getProviderActor(token);
  if (!actor) return fail("Log in to use the provider desk.", 401);
  if (body.action === "create") {
    if (actor.role !== "admin") return fail("Only the founder admin can add profiles here.", 403);
    if (!isProviderKind(body.kind)) return fail("Choose doctor or hospital.", 400);
    const selectedId = createAdminDraft(body.kind);
    return reply({ role: actor.role, profiles: dashboardProfiles(actor), selectedId }, 201);
  }
  if (body.action === "save" || body.action === "publish") {
    const publish = body.action === "publish";
    if (publish && actor.role !== "admin") return fail("Only the founder admin can publish.", 403);
    const fields = readDraft(body.profile);
    const profile = body.profile as { theme?: unknown; photo?: unknown } | undefined;
    const theme = profileThemes.find(item => item === profile?.theme);
    const photo = profile?.photo;
    if (typeof body.id !== "string" || !fields || !theme || !validPhoto(photo)) {
      return fail("Check the profile fields and use a JPEG, PNG or WebP photo up to 768 KB.", 400);
    }
    if (publish && (!fields.name || !fields.area || !fields.specialty || !fields.description)) {
      return fail("Complete name, area, specialty or services, and description before publishing.", 400);
    }
    if (!saveProviderProfile(actor, body.id, { ...fields, theme, photo }, publish)) return fail("Profile not found.", 404);
    return reply({ role: actor.role, profiles: dashboardProfiles(actor) });
  }
  if (body.action === "draft") {
    if (typeof body.notes !== "string" || !body.notes.trim() || body.notes.length > 2000 || !isProviderKind(body.kind)) {
      return fail("Enter up to 2,000 characters of fictional provider details.", 400);
    }
    if (actor.role !== "admin" && actor.role !== body.kind) return fail("Choose your own provider type.", 403);
    return reply(await draftProviderProfile(body.notes.trim(), body.kind, Boolean(process.env.OPENAI_API_KEY) && takeDraftCredit(actor)));
  }
  return fail("Unknown action.", 400);
}
