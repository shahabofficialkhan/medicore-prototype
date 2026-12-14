import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { closeRuntimePools } from "../lib/mysql-client.ts";
import { GET as getPatient, POST as postPatient } from "../app/api/patient/route.ts";
import { POST as postBooking } from "../app/api/bookings/route.ts";
import { GET as getSlots } from "../app/api/slots/route.ts";

const database = process.env.SWCARE_MYSQL_DATABASE ?? "";
const socket = process.env.SWCARE_MYSQL_SOCKET ?? "";
const validSandboxSocket = /^(?:\/private)?\/tmp\/swcare\.[A-Za-z0-9]+\/mysql\.sock$/.test(socket);
const credentials = [
  [process.env.SWCARE_AUTH_SMOKE_LOGIN, process.env.SWCARE_AUTH_SMOKE_PASSWORD],
  [process.env.SWCARE_AUTH_SMOKE_LOGIN_2, process.env.SWCARE_AUTH_SMOKE_PASSWORD_2]
];

if (
  process.env.SWCARE_DB_DRIVER !== "mysql"
  || process.env.SWCARE_BOOKING_SMOKE_DISPOSABLE !== "I_UNDERSTAND"
  || !/^qa[a-f0-9]{32}$/i.test(database)
  || !validSandboxSocket
  || credentials.some(([login, password]) => !login || !password)
) {
  throw new Error("Use a fresh private qa<uuid> MySQL sandbox, explicit disposable confirmation, and two privately provisioned fictional patient logins.");
}

const patientEndpoint = "http://localhost/api/patient";
const slotsEndpoint = "http://localhost/api/slots?city=Lahore";
const bookingEndpoint = "http://localhost/api/bookings";

function requestJson(endpoint: string, body: Record<string, unknown>, cookie?: string): Request {
  return new Request(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: JSON.stringify(body)
  });
}

async function signIn(login: string, password: string): Promise<{ cookie: string; profile: { id: string } }> {
  const response = await postPatient(requestJson(patientEndpoint, { action: "login", email: login, password }));
  assert.equal(response.status, 200);
  const data = await response.json();
  const cookie = response.headers.get("Set-Cookie")?.split(";", 1)[0];
  assert.ok(cookie);
  assert.match(cookie, /^swcare-patient-session=[a-f0-9]{64}$/);
  assert.equal(typeof data.profile?.id, "string");
  return { cookie, profile: data.profile };
}

async function reserve(
  slotId: string,
  requestId: string,
  cookie: string,
  forgedPatientId: string
): Promise<{ response: Response; data: Record<string, unknown> }> {
  const response = await postBooking(requestJson(bookingEndpoint, {
    slotId,
    requestId,
    patientId: forgedPatientId
  }, cookie));
  return { response, data: await response.json() };
}

function responseErrorCode(data: Record<string, unknown>): string | undefined {
  const error = data.error;
  if (!error || typeof error !== "object" || Array.isArray(error) || !("code" in error)) return undefined;
  return typeof error.code === "string" ? error.code : undefined;
}

try {
  const [patientOne, patientTwo] = await Promise.all(credentials.map(([login, password]) => signIn(login!, password!)));
  const search = await getSlots(new Request(slotsEndpoint));
  assert.equal(search.status, 200);
  const searchData = await search.json();
  assert.ok(Array.isArray(searchData.slots));
  assert.ok(searchData.slots.length >= 2, "fresh schedule must have two open Lahore slots");
  const [contestedSlot, replaySlot] = searchData.slots;
  assert.equal(contestedSlot.area, "Lahore");
  assert.equal(contestedSlot.consultationFeePKR, null);
  assert.equal(typeof contestedSlot.specialty, "string");

  const unauthenticated = await postBooking(requestJson(bookingEndpoint, {
    slotId: contestedSlot.slotId,
    requestId: `smoke-${randomUUID()}`,
    statusOnly: true
  }));
  assert.equal(unauthenticated.status, 401);

  const requestIds = [`smoke-${randomUUID()}`, `smoke-${randomUUID()}`];
  const contenders = await Promise.all([
    reserve(contestedSlot.slotId, requestIds[0], patientOne.cookie, patientTwo.profile.id),
    reserve(contestedSlot.slotId, requestIds[1], patientTwo.cookie, patientOne.profile.id)
  ]);
  const winnerIndex = contenders.findIndex(({ response }) => response.status === 200);
  const loserIndex = winnerIndex === 0 ? 1 : 0;
  assert.notEqual(winnerIndex, -1, "one concurrent patient must reserve the slot");
  assert.equal(contenders[loserIndex].response.status, 409);
  assert.equal(responseErrorCode(contenders[loserIndex].data), "SLOT_UNAVAILABLE");

  const winningPatient = winnerIndex === 0 ? patientOne : patientTwo;
  const losingPatient = winnerIndex === 0 ? patientTwo : patientOne;
  const winningRequestId = requestIds[winnerIndex];
  const saved = contenders[winnerIndex].data;
  assert.equal(saved.status, "confirmed");
  assert.equal(saved.slotId, contestedSlot.slotId);
  assert.equal(saved.area, "Lahore");
  assert.equal(saved.consultationFeePKR, null);
  assert.equal(typeof saved.reference, "string");
  assert.equal(saved.specialty, contestedSlot.specialty);

  const replay = await reserve(contestedSlot.slotId, winningRequestId, winningPatient.cookie, losingPatient.profile.id);
  assert.equal(replay.response.status, 200);
  assert.equal(replay.data.reference, saved.reference);

  const statusOnly = await postBooking(requestJson(bookingEndpoint, {
    slotId: contestedSlot.slotId,
    requestId: winningRequestId,
    statusOnly: true
  }, winningPatient.cookie));
  assert.equal(statusOnly.status, 200);
  assert.equal((await statusOnly.json()).reference, saved.reference);

  const crossPatientRead = await postBooking(requestJson(bookingEndpoint, {
    slotId: contestedSlot.slotId,
    requestId: winningRequestId,
    statusOnly: true
  }, losingPatient.cookie));
  assert.equal(crossPatientRead.status, 404);
  assert.equal((await crossPatientRead.json()).error.code, "BOOKING_NOT_FOUND");

  const sameRequestId = `smoke-${randomUUID()}`;
  const identicalContenders = await Promise.all([
    reserve(replaySlot.slotId, sameRequestId, winningPatient.cookie, losingPatient.profile.id),
    reserve(replaySlot.slotId, sameRequestId, winningPatient.cookie, losingPatient.profile.id)
  ]);
  assert.deepEqual(
    identicalContenders.map(({ response }) => response.status),
    [200, 200],
    `same-reference calls must replay one receipt; received ${identicalContenders.map(({ response, data }) => `${response.status}:${responseErrorCode(data) ?? "saved"}`).join(",")}`
  );
  assert.equal(identicalContenders[0].data.reference, identicalContenders[1].data.reference);

  const refreshed = await getSlots(new Request(slotsEndpoint));
  assert.equal(refreshed.status, 200);
  const refreshedData = await refreshed.json();
  assert.ok(!refreshedData.slots.some((slot: { slotId: string }) => slot.slotId === contestedSlot.slotId));

  const savedHistory = await getPatient(new Request(patientEndpoint, {
    headers: { Cookie: winningPatient.cookie }
  }));
  assert.equal(savedHistory.status, 200);
  const historyData = await savedHistory.json();
  assert.ok(historyData.visits.some((visit: { reference: string }) => visit.reference === saved.reference));

  await postPatient(requestJson(patientEndpoint, { action: "logout" }, winningPatient.cookie));
  const reauthenticated = await signIn(
    credentials[winnerIndex][0]!,
    credentials[winnerIndex][1]!
  );
  const persistedHistory = await getPatient(new Request(patientEndpoint, {
    headers: { Cookie: reauthenticated.cookie }
  }));
  assert.ok((await persistedHistory.json()).visits.some((visit: { reference: string }) => visit.reference === saved.reference));

  console.log("PASS MySQL patient routes: city-level search, concurrent slot exclusion, same-reference replay, status-only receipt, cross-patient denial, session-bound owner, fee/specialty fidelity, and persistent history");
} finally {
  await closeRuntimePools();
}
