import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BookingStore } from "../lib/booking-store.ts";
import { PatientStore } from "../lib/patient-store.ts";
import { WorkspaceStore, type WorkspaceActor } from "../lib/workspace-store.ts";

process.env.SWCARE_DB_DRIVER = "sqlite";

test("patient bookings, doctor visits, campus OPD and reports share one database with role scopes", async () => {
  const directory = mkdtempSync(join(tmpdir(), "swcare-journeys-"));
  const path = join(directory, "shared.sqlite");
  const bookings = new BookingStore(path);
  const patients = new PatientStore(path);
  const workspace = new WorkspaceStore(path);
  try {
    const patient = await patients.register({ name: "Demo Patient", email: "patient@example.test", contact: "03001234567", dateOfBirth: "1990-01-01", sex: "female", password: "fictional-demo-password" });
    assert(patient);
    const independentSlot = bookings.listSlots({ area: "johar-town", doctorName: "Amina" })[0];
    assert(independentSlot);
    const guestBooking = bookings.book({ slotId: independentSlot.slotId, patientId: patient.id, requestId: "patient-own-booking", guest: { name: patient.name, contact: patient.contact }, attendee: { type: "someone_else", fullName: "Family Demo" } });
    assert.equal(guestBooking.kind, "confirmed");
    if (guestBooking.kind !== "confirmed") return;
    assert.equal(guestBooking.booking.attendeeName, "Family Demo");
    assert.equal(guestBooking.booking.consultationFeePKR, 1500);
    assert.equal(workspace.appointments({ role: "doctor", actorId: "doctor-amina" }).some((visit) => visit.slotId === independentSlot.slotId), true);
    assert.deepEqual(workspace.recordVisitAction({ role: "doctor", actorId: "doctor-amina" }, independentSlot.slotId, "check_in"), { ok: true, status: "checked_in" });
    assert.deepEqual(workspace.recordVisitAction({ role: "doctor", actorId: "doctor-amina" }, independentSlot.slotId, "complete"), { ok: true, status: "completed" });
    assert.equal(patients.visits(patient.id)[0]?.status, "completed");

    const campusSlot = bookings.listSlots({ area: "johar-town", doctorName: "Saad" })[0];
    assert(campusSlot);
    assert.equal(campusSlot.clinicName, "Demo Community Hospital");
    const campusBooking = bookings.book({ slotId: campusSlot.slotId, patientId: patient.id, requestId: "campus-booking", guest: { name: patient.name, contact: patient.contact }, attendee: { type: "myself", fullName: patient.name } });
    assert.equal(campusBooking.kind, "confirmed");
    const reception: WorkspaceActor = { role: "reception", actorId: "reception-main" };
    assert.equal(workspace.appointments(reception).some((visit) => visit.slotId === campusSlot.slotId), true);
    assert.deepEqual(workspace.recordVisitAction({ role: "doctor", actorId: "doctor-amina" }, campusSlot.slotId, "check_in"), { ok: false, code: "NOT_FOUND" });
    assert.deepEqual(workspace.recordVisitAction(reception, campusSlot.slotId, "check_in"), { ok: true, status: "checked_in" });
    assert.deepEqual(workspace.recordVisitAction(reception, campusSlot.slotId, "complete"), { ok: true, status: "completed" });
    assert.equal((workspace.dashboard({ role: "hospital_admin", actorId: "hospital-admin-main" }, "reports") as { completedVisits: number }).completedVisits, 1);

    assert.deepEqual(workspace.reviewAffiliation({ role: "finance", actorId: "finance-main" }, "Dr. Hira Example", "approve"), { ok: false, code: "FORBIDDEN" });
    assert.equal(workspace.reviewAffiliation({ role: "hospital_admin", actorId: "hospital-admin-main" }, "Dr. Hira Example", "approve").ok, true);
    assert(workspace.publicRoster().some((row) => row.doctorName === "Dr. Hira Example"));
    assert(bookings.listSlots({ area: "johar-town", doctorName: "Hira", specialty: "pediatrician" }).some((slot) => slot.clinicName === "Demo Community Hospital"));

    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(tomorrow);
    const doctor: WorkspaceActor = { role: "doctor", actorId: "doctor-amina" };
    const published = workspace.publishAvailability(doctor, { date, start: "20:00", end: "21:00", duration: 30 });
    assert.equal(published.ok, true);
    assert.deepEqual(workspace.publishAvailability(doctor, { date, start: "20:15", end: "20:45", duration: 30 }), { ok: false, code: "OVERLAP" });

    const walkin = workspace.addWalkIn(reception, { patientLabel: "Walk-in Demo", department: "General Medicine", doctorName: "Dr. Saad Example" });
    assert.equal(walkin.ok, true);
    if (walkin.ok) assert.deepEqual(workspace.recordWalkInAction(reception, walkin.id, "complete"), { ok: true, status: "completed" });
  } finally {
    workspace.close(); patients.close(); bookings.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("patient account session owns the booking even when the client submits another owner ID", async () => {
  const directory = mkdtempSync(join(tmpdir(), "swcare-account-api-"));
  const path = join(directory, "patient.sqlite");
  const originalPath = process.env.MEDICORE_DATABASE_PATH;
  process.env.MEDICORE_DATABASE_PATH = path;
  try {
    const { getPatientStore } = await import("../lib/patient-store.ts");
    const { getBookingStore } = await import("../lib/booking-store.ts");
    const { POST } = await import("../app/api/bookings/route.ts");
    const patientStore = getPatientStore();
    const profile = await patientStore.register({ name: "Patient Demo", email: "account@example.test", contact: "demo@example.test", dateOfBirth: "1990-01-01", sex: "male", password: "a-long-fictional-password" });
    assert(profile);
    const token = patientStore.createSession(profile.id);
    const slot = getBookingStore().listSlots({ area: "johar-town", doctorName: "Amina" })[0];
    assert(slot);
    const requestId = "account-owned-request";
    const response = await POST(new Request("http://localhost/api/bookings", { method: "POST", headers: { "Content-Type": "application/json", Cookie: `swcare-patient-session=${token}` }, body: JSON.stringify({ slotId: slot.slotId, requestId, patientId: "attacker-controlled-id", guest: { name: profile.name, contact: profile.email }, attendee: { type: "myself", fullName: profile.name } }) }));
    assert.equal(response.status, 201);
    const saved = await response.json() as { reference: string };
    assert.equal(patientStore.visits(profile.id).length, 1);
    assert.equal(patientStore.visits("attacker-controlled-id").length, 0);
    const retry = await POST(new Request("http://localhost/api/bookings", { method: "POST", headers: { "Content-Type": "application/json", Cookie: `swcare-patient-session=${token}` }, body: JSON.stringify({ slotId: slot.slotId, requestId, patientId: "attacker-controlled-id", statusOnly: true }) }));
    assert.equal(retry.status, 200);
    assert.equal((await retry.json() as { reference: string }).reference, saved.reference);
    patientStore.close(); getBookingStore().close();
  } finally {
    if (originalPath === undefined) delete process.env.MEDICORE_DATABASE_PATH; else process.env.MEDICORE_DATABASE_PATH = originalPath;
    rmSync(directory, { recursive: true, force: true });
  }
});
