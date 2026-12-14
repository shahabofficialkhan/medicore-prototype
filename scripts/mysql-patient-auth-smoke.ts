import assert from "node:assert/strict";
import { closeRuntimePools } from "../lib/mysql-client.ts";
import { GET, POST } from "../app/api/patient/route.ts";

const login = process.env.SWCARE_AUTH_SMOKE_LOGIN;
const password = process.env.SWCARE_AUTH_SMOKE_PASSWORD;
if (process.env.SWCARE_DB_DRIVER !== "mysql" || !login || !password) {
  throw new Error("Set MySQL mode and a privately provisioned fictional patient login for this smoke test.");
}

const endpoint = "http://localhost/api/patient";
const post = (body: Record<string, unknown>, cookie?: string) => POST(new Request(endpoint, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ...(cookie ? { Cookie: cookie } : {})
  },
  body: JSON.stringify(body)
}));

try {
  const unknown = await post({ action: "login", email: `${login}-unknown`, password });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.headers.get("Set-Cookie"), null);

  const invalid = await post({ action: "login", email: login, password: `${password}wrong` });
  assert.equal(invalid.status, 401);
  assert.equal(invalid.headers.get("Set-Cookie"), null);

  const authenticated = await post({ action: "login", email: login, password });
  assert.equal(authenticated.status, 200);
  const authData = await authenticated.json();
  assert.equal(authData.signedIn, true);
  assert.equal(authData.registrationAvailable, false);

  const cookie = authenticated.headers.get("Set-Cookie")?.split(";", 1)[0];
  assert.ok(cookie);
  assert.match(cookie, /^swcare-patient-session=[a-f0-9]{64}$/);

  const session = await GET(new Request(endpoint, { headers: { Cookie: cookie } }));
  assert.equal(session.status, 200);
  const sessionData = await session.json();
  assert.equal(sessionData.signedIn, true);
  assert.equal(sessionData.profile.id, authData.profile.id);
  assert.ok(Array.isArray(sessionData.visits));

  const logout = await post({ action: "logout" }, cookie);
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("Set-Cookie") ?? "", /Max-Age=0/);

  const revoked = await GET(new Request(endpoint, { headers: { Cookie: cookie } }));
  assert.equal(revoked.status, 200);
  assert.deepEqual(await revoked.json(), { signedIn: false, registrationAvailable: false });
  console.log("PASS MySQL patient password verification, persisted session, private history read, logout revocation");
} finally {
  await closeRuntimePools();
}
