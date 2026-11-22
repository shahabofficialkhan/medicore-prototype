import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BookingStore } from "../lib/booking-store.ts";
import { validateSlotFilters } from "../lib/slot-filters.ts";

function withStore(run: (store: BookingStore, setNow: (next: Date) => void) => void | Promise<void>) {
  const directory = mkdtempSync(join(tmpdir(), "medicore-booking-test-"));
  let now = new Date("2030-06-01T09:00:00+05:00");
  const store = new BookingStore(join(directory, "demo.sqlite"), () => now);
  return Promise.resolve(run(store, (next) => { now = next; })).finally(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
}

test("lists only open fictional slots matching the requested filters", async () => {
  await withStore((store) => {
    const slots = store.listSlots({ area: "Johar Town", date: "2030-06-01", after: "17:00", specialty: "general physician", doctorName: "Amina" });
    assert.deepEqual(slots.map((slot) => slot.slotId), ["slot-20300601-01", "slot-20300601-02"]);
  });
});

test("saves a booking and replays the original reference for the same request", async () => {
  await withStore((store) => {
    const request = { slotId: "slot-20300601-01", requestId: "req-demo-01", patientId: "demo-patient-01" };
    const created = store.book(request);
    assert.equal(created.kind, "confirmed");
    assert.equal(created.created, true);
    if (created.kind !== "confirmed") return;

    const replay = store.book(request);
    assert.equal(replay.kind, "confirmed");
    assert.equal(replay.created, false);
    if (replay.kind !== "confirmed") return;
    assert.equal(replay.booking.reference, created.booking.reference);
    const remaining = store.listSlots({ area: "Johar Town", date: "2030-06-01" });
    assert.ok(!remaining.some((slot) => slot.slotId === request.slotId));
    assert.ok(remaining.some((slot) => slot.slotId === "slot-20300601-02"));
  });
});

test("saves private guest details without exposing them in confirmations and protects changed guest requests", async () => {
  await withStore((store) => {
    const request = {
      slotId: "slot-20300601-01", requestId: "req-guest-01", patientId: "demo-guest-browser",
      guest: { name: "Ayesha Fictional", contact: "ayesha@example.test" }
    };
    const created = store.book(request);
    assert.equal(created.kind, "confirmed");
    if (created.kind !== "confirmed") return;
    assert.equal("guest" in created.booking, false);
    assert.equal(JSON.stringify(created.booking).includes("ayesha@example.test"), false);

    const replay = store.book({ slotId: request.slotId, requestId: request.requestId, patientId: request.patientId });
    assert.equal(replay.kind, "confirmed");
    if (replay.kind !== "confirmed") return;
    assert.equal(replay.booking.reference, created.booking.reference);
    assert.deepEqual(store.book({ ...request, guest: { name: "Changed Fictional", contact: "changed@example.test" } }), { kind: "request_id_conflict" });
    const recovered = store.book({ slotId: request.slotId, requestId: request.requestId, patientId: request.patientId, statusOnly: true });
    assert.equal(recovered.kind, "confirmed");
    if (recovered.kind === "confirmed") assert.equal(recovered.booking.reference, created.booking.reference);
  });
});

test("status-only retries never create a missing booking", async () => {
  await withStore((store) => {
    const request = { slotId: "slot-20300601-01", requestId: "req-status-only", patientId: "demo-guest", statusOnly: true };
    assert.deepEqual(store.book(request), { kind: "not_found" });
    const saved = store.book({ ...request, statusOnly: false, guest: { name: "Demo Guest", contact: "03001234567" } });
    assert.equal(saved.kind, "confirmed");
    if (saved.kind !== "confirmed") return;
    const replay = store.book(request);
    assert.equal(replay.kind, "confirmed");
    if (replay.kind === "confirmed") assert.equal(replay.booking.reference, saved.booking.reference);
  });
});

test("allows exactly one competing request to reserve a slot", async () => {
  await withStore(async (store) => {
    const results = await Promise.all([
      Promise.resolve().then(() => store.book({ slotId: "slot-20300601-02", requestId: "req-a", patientId: "patient-a" })),
      Promise.resolve().then(() => store.book({ slotId: "slot-20300601-02", requestId: "req-b", patientId: "patient-b" }))
    ]);
    assert.equal(results.filter((result) => result.kind === "confirmed").length, 1);
    assert.equal(results.filter((result) => result.kind === "slot_unavailable").length, 1);
  });
});

test("rejects new reservations for slots that have started", async () => {
  await withStore((store, setNow) => {
    setNow(new Date("2030-06-01T17:30:00+05:00"));
    assert.deepEqual(store.book({ slotId: "slot-20300601-01", requestId: "req-past", patientId: "patient-past" }), {
      kind: "slot_unavailable"
    });
  });
});

test("replays a saved booking after its slot has started", async () => {
  await withStore((store, setNow) => {
    const request = { slotId: "slot-20300601-01", requestId: "req-replay", patientId: "patient-replay" };
    const created = store.book(request);
    assert.equal(created.kind, "confirmed");
    if (created.kind !== "confirmed") return;

    setNow(new Date("2030-06-01T17:31:00+05:00"));
    const replay = store.book(request);
    assert.equal(replay.kind, "confirmed");
    if (replay.kind !== "confirmed") return;
    assert.equal(replay.created, false);
    assert.equal(replay.booking.reference, created.booking.reference);
  });
});

test("validates impossible date and time filters while allowing an empty valid search", async () => {
  assert.equal(validateSlotFilters(new URLSearchParams("area=johar-town&date=2030-02-29")).error, "date must be a real calendar date using YYYY-MM-DD.");
  assert.equal(validateSlotFilters(new URLSearchParams("area=johar-town&date=2030-06-01&after=24:00")).error, "after must use a valid 24-hour HH:MM time.");

  await withStore((store) => {
    const validation = validateSlotFilters(new URLSearchParams("area=Johar%20Town&date=2030-06-01&after=23:00&specialty=dermatologist"));
    assert.equal(validation.ok, true);
    if (!validation.ok) return;
    assert.deepEqual(store.listSlots(validation.filters), []);
  });
});

test("replenishes the rolling schedule without restarting or resetting reservations", async () => {
  await withStore((store, setNow) => {
    const request = { slotId: "slot-20300601-01", requestId: "req-rolling", patientId: "patient-rolling" };
    const created = store.book(request);
    assert.equal(created.kind, "confirmed");
    if (created.kind !== "confirmed") return;

    setNow(new Date("2030-06-10T09:00:00+05:00"));
    const filters = { area: "Johar Town", date: "2030-06-10", after: "17:00", specialty: "general physician", doctorName: "Amina" };
    const futureSlots = store.listSlots(filters);
    assert.deepEqual(futureSlots.map((slot) => slot.slotId), ["slot-20300610-01", "slot-20300610-02"]);

    const replay = store.book(request);
    assert.equal(replay.kind, "confirmed");
    if (replay.kind !== "confirmed") return;
    assert.equal(replay.created, false);
    assert.equal(replay.booking.reference, created.booking.reference);
    assert.deepEqual(store.listSlots(filters), futureSlots);
  });
});


test("offers distinct PKT slots with useful variation across the fictional catalog", async () => {
  await withStore((store, setNow) => {
    setNow(new Date("2030-06-01T08:00:00+05:00"));
    const areas = ["Johar Town", "Gulberg", "Model Town", "DHA"];
    const slots = areas.flatMap((area) => store.listSlots({ area }));
    for (const area of areas) {
      const options = store.listSlots({ area, date: "2030-06-01", after: "17:00", specialty: "general physician" });
      assert.equal(new Set(options.map((slot) => slot.doctorName)).size, 5);
      assert.ok(new Set(options.map((slot) => slot.consultationFeePKR)).size >= 4);
    }
    assert.equal(slots.length, 1248);
    assert.equal(new Set(slots.map((slot) => slot.slotId)).size, 1248);
    assert.equal(new Set(slots.map((slot) => slot.clinicName)).size, 28);
    assert.equal(new Set(slots.map((slot) => slot.doctorName)).size, 52);
    assert.equal(new Set(slots.map((slot) => slot.specialty)).size, 4);

    const filtered = store.listSlots({
      area: "Model Town", date: "2030-06-01", after: "15:00", specialty: "ENT specialist", doctorName: "Taha"
    });
    assert.deepEqual(filtered.map(({ startsAt }) => startsAt), [
      "2030-06-01T16:00:00+05:00", "2030-06-01T19:00:00+05:00"
    ]);

    const slot = filtered[0];
    const result = store.book({ slotId: slot.slotId, patientId: "demo-profile", requestId: "demo-profile-booking" });
    assert.equal(result.kind, "confirmed");
    assert.deepEqual(store.listSlots({ area: "Model Town", date: "2030-06-01", doctorName: "Taha" }).map((item) => item.slotId),
      ["slot-20300601-taha-1130", "slot-20300601-taha-1900"]);
  });
});
