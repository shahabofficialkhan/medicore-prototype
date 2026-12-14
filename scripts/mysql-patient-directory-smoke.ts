import assert from "node:assert/strict";
import { closeRuntimePools } from "../lib/mysql-client.ts";
import { GET as getDoctors } from "../app/api/doctors/route.ts";
import { GET as getHospitals } from "../app/api/hospitals/route.ts";
import { GET as getSlots } from "../app/api/slots/route.ts";

const database = process.env.SWCARE_MYSQL_DATABASE ?? "";
const socket = process.env.SWCARE_MYSQL_SOCKET ?? "";
const validSandboxSocket = /^(?:\/private)?\/tmp\/swcare\.[A-Za-z0-9]+\/mysql\.sock$/.test(socket);
if (
  process.env.SWCARE_DB_DRIVER !== "mysql"
  || !/^qa[a-f0-9]{32}$/i.test(database)
  || !validSandboxSocket
  || !process.env.SWCARE_MYSQL_PATIENT_USER
  || !process.env.SWCARE_MYSQL_PATIENT_PASSWORD
) {
  throw new Error(
    `Invalid smoke configuration: mysql=${process.env.SWCARE_DB_DRIVER === "mysql"}, `
    + `database=${/^qa[a-f0-9]{32}$/i.test(database)}, `
    + `socket=${validSandboxSocket}, `
    + `patientPool=${Boolean(process.env.SWCARE_MYSQL_PATIENT_USER && process.env.SWCARE_MYSQL_PATIENT_PASSWORD)}.`
  );
}

async function json<T>(response: Response): Promise<T> {
  assert.equal(response.status, 200, await response.clone().text());
  return response.json() as Promise<T>;
}

try {
  const doctors = await json<{ doctors: Array<Record<string, unknown>> }>(
    await getDoctors(new Request("http://localhost/api/doctors"))
  );
  assert.ok(doctors.doctors.some((doctor) => doctor.doctorId === "D01"));
  assert.ok(!JSON.stringify(doctors).includes("@example.test"));
  assert.ok(!JSON.stringify(doctors).includes("Demo qualification"));

  const onlineDoctors = await json<{ doctors: Array<Record<string, unknown>> }>(
    await getDoctors(new Request("http://localhost/api/doctors?mode=ONLINE"))
  );
  assert.ok(onlineDoctors.doctors.some((doctor) =>
    doctor.doctorId === "D02"
    && doctor.consultationMode === "ONLINE"
    && doctor.city === null
    && doctor.street === null
  ));
  const invalidOnlineLocation = await getDoctors(
    new Request("http://localhost/api/doctors?mode=ONLINE&city=Lahore")
  );
  assert.equal(invalidOnlineLocation.status, 400);

  const hospitals = await json<{ hospitals: Array<Record<string, unknown>> }>(
    await getHospitals(new Request("http://localhost/api/hospitals?hospitalId=H01"))
  );
  assert.ok(hospitals.hospitals.some((hospital) =>
    hospital.hospitalId === "H01"
    && hospital.branchId === "B01"
    && hospital.doctorId === "D01"
  ));
  assert.ok(!JSON.stringify(hospitals).includes("@example.test"));
  assert.ok(!JSON.stringify(hospitals).includes("Demo registration"));

  const inPerson = await json<{ slots: Array<Record<string, unknown>> }>(
    await getSlots(new Request("http://localhost/api/slots?city=Lahore&mode=IN_PERSON"))
  );
  assert.ok(inPerson.slots.length >= 1);
  const chosen = inPerson.slots[0];
  assert.equal(chosen.consultationMode, "IN_PERSON");
  assert.equal(typeof chosen.locationId, "string");
  const selectedLocation = await json<{ slots: Array<Record<string, unknown>> }>(
    await getSlots(new Request(
      `http://localhost/api/slots?city=Lahore&mode=IN_PERSON&locationId=${encodeURIComponent(String(chosen.locationId))}`
    ))
  );
  assert.ok(selectedLocation.slots.length >= 1);
  assert.ok(selectedLocation.slots.every((slot) => slot.locationId === chosen.locationId));

  const onlineSlots = await json<{ slots: Array<Record<string, unknown>> }>(
    await getSlots(new Request("http://localhost/api/slots?mode=ONLINE"))
  );
  assert.ok(onlineSlots.slots.some((slot) =>
    slot.doctorId === "D02"
    && slot.consultationMode === "ONLINE"
    && slot.locationId === null
    && slot.city === null
    && slot.street === null
  ));

  const absentCity = await json<{ slots: Array<Record<string, unknown>> }>(
    await getSlots(new Request("http://localhost/api/slots?city=Karachi&mode=IN_PERSON"))
  );
  assert.equal(absentCity.slots.length, 0);

  console.log("PASS MySQL directory routes: doctor and hospital records, approved roster, location filtering, online mode, privacy omissions, and empty recorded-city results");
} finally {
  await closeRuntimePools();
}
