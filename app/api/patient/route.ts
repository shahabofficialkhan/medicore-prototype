import { requireSqliteDriver } from "../../../lib/database-mode.ts";
import { PasswordVerificationBusyError } from "../../../lib/mysql-credentials.ts";
import {
  authenticateMysqlPatient,
  getMysqlPatientSession,
  hasPatientSessionCookie,
  listMysqlPatientBookings,
  patientSessionCookieName,
  patientSessionTokenFromRequest,
  revokeMysqlPatientSession
} from "../../../lib/mysql-patient-auth.ts";
import { getPatientStore } from "../../../lib/patient-store.ts";

export const runtime = "nodejs";

function expiredCookie(): string {
  return `${patientSessionCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function sessionCookie(token: string, request: Request): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${patientSessionCookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`;
}

function unavailable(message: string): Response {
  return Response.json(
    { error: { code: "PATIENT_ENROLLMENT_UNAVAILABLE", message } },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(request: Request) {
  if (process.env.SWCARE_DB_DRIVER === "mysql") {
    const token = patientSessionTokenFromRequest(request);
    if (!token) {
      return Response.json(
        { signedIn: false, registrationAvailable: false },
        {
          headers: {
            "Cache-Control": "no-store",
            ...(hasPatientSessionCookie(request) ? { "Set-Cookie": expiredCookie() } : {})
          }
        }
      );
    }

    const actor = await getMysqlPatientSession(token);
    if (!actor) {
      await revokeMysqlPatientSession(token);
      return Response.json(
        { signedIn: false, registrationAvailable: false },
        { headers: { "Set-Cookie": expiredCookie(), "Cache-Control": "no-store" } }
      );
    }
    return Response.json(
      { signedIn: true, registrationAvailable: false, profile: actor, visits: await listMysqlPatientBookings(actor.id) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const driverUnavailable = requireSqliteDriver();
  if (driverUnavailable) return driverUnavailable;

  const store = getPatientStore();
  const actor = store.actorFromRequest(request);
  if (!actor) {
    return Response.json(
      { signedIn: false, registrationAvailable: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  return Response.json(
    { signedIn: true, registrationAvailable: true, profile: actor, visits: store.visits(actor.id) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const mysqlSelected = process.env.SWCARE_DB_DRIVER === "mysql";
  if (!mysqlSelected) {
    const driverUnavailable = requireSqliteDriver();
    if (driverUnavailable) return driverUnavailable;
  }

  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "A JSON body is required." } },
      { status: 400 }
    );
  }
  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "A JSON object is required." } },
      { status: 400 }
    );
  }
  const body = parsedBody as Record<string, unknown>;

  if (mysqlSelected) {
    if (body.action === "logout") {
      const token = patientSessionTokenFromRequest(request);
      if (token) await revokeMysqlPatientSession(token);
      return Response.json(
        { signedIn: false },
        { headers: { "Set-Cookie": expiredCookie(), "Cache-Control": "no-store" } }
      );
    }
    if (body.action === "register") {
      return unavailable("MySQL patient enrollment is not configured. Use an account provisioned for this fictional demo.");
    }
    if (body.action !== "login" || typeof body.email !== "string" || typeof body.password !== "string") {
      return Response.json(
        { error: { code: "INVALID_INPUT", message: "Enter the exact account login and password." } },
        { status: 400 }
      );
    }

    let result;
    try {
      result = await authenticateMysqlPatient(body.email, body.password);
    } catch (error) {
      if (!(error instanceof PasswordVerificationBusyError)) throw error;
      return Response.json(
        { error: { code: "AUTHENTICATION_BUSY", message: "Too many sign-in requests are being checked. Try again shortly." } },
        { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "1" } }
      );
    }
    if (!result) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "Login or password did not match an active patient account." } },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    return Response.json(
      { signedIn: true, registrationAvailable: false, profile: result.profile },
      { headers: { "Set-Cookie": sessionCookie(result.token, request), "Cache-Control": "no-store" } }
    );
  }

  const store = getPatientStore();
  if (body.action === "logout") {
    store.clearSession(request);
    return Response.json(
      { signedIn: false },
      { headers: { "Set-Cookie": expiredCookie(), "Cache-Control": "no-store" } }
    );
  }
  let profile;
  if (body.action === "register" && typeof body.name === "string" && typeof body.email === "string" && typeof body.contact === "string" && typeof body.password === "string" && typeof body.dateOfBirth === "string" && typeof body.sex === "string") {
    profile = await store.register({ name: body.name, email: body.email, contact: body.contact, password: body.password, dateOfBirth: body.dateOfBirth, sex: body.sex });
  } else if (body.action === "login" && typeof body.email === "string" && typeof body.password === "string") {
    profile = await store.authenticate(body.email, body.password);
  } else {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "Enter the requested account details." } },
      { status: 400 }
    );
  }
  if (!profile) {
    return Response.json(
      { error: { code: body.action === "register" ? "INVALID_INPUT" : "UNAUTHORIZED", message: body.action === "register" ? "Check the name, email, password (at least 4 characters), date of birth, sex, and phone number." : "Email or password did not match." } },
      { status: body.action === "register" ? 400 : 401 }
    );
  }
  const token = store.createSession(profile.id);
  return Response.json(
    { signedIn: true, registrationAvailable: true, profile },
    { headers: { "Set-Cookie": sessionCookie(token, request), "Cache-Control": "no-store" } }
  );
}
