import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { POST } from "../app/api/intake/route.ts";
import { getPKTDate } from "../lib/intake.ts";
import { BookingStore } from "../lib/booking-store.ts";

test("production intake route grounds added preferences and enforces safety and budget", async () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = { ...process.env };
  let calls = 0;
  const now = new Date();
  const date = getPKTDate(now, 1);
  globalThis.fetch = async (_url, init) => {
    calls++;
    const input = JSON.parse(JSON.parse(String(init?.body)).input);
    const kids = input.message.startsWith("Kids");
    return Response.json({ status: "completed", output: [{ type: "message", content: [{
      type: "output_text", text: JSON.stringify({
        area: "dha", date, specialty: kids || /(?:not|except(?: for)?) (?:a )?kids doctor/i.test(input.message) ? "pediatrician" : "general-physician",
        doctorName: kids ? null : "Dr. Sana Example", after: kids ? "17:00" : null
      })
    }] }] });
  };
  const invoke = async (message: string) => (await POST(new Request("http://localhost/api/intake", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message })
  }))).json();
  const store = new BookingStore(join(mkdtempSync(join(tmpdir(), "medicore-route-")), "demo.sqlite"), () => now);
  try {
    process.env.MEDICORE_INTAKE_MODE = "openai";
    process.env.OPENAI_API_KEY = "fictional-mock-key";
    const any = await invoke("Any appointment in DHA tomorrow");
    assert.equal(any.status, "ready");
    assert.deepEqual(any.filters, { area: "dha", date });
    assert.deepEqual(store.listSlots(any.filters), store.listSlots({ area: "dha", date }));
    for (const message of [
      "Any appointment in DHA tomorrow, not a kids doctor",
      "Any appointment in DHA tomorrow, except for a kids doctor"
    ]) {
      const excludedKids = await invoke(message);
      assert.equal(excludedKids.status, "manual_search", message);
      assert.equal(excludedKids.mode, "simulated", message);
    }
    const kids = await invoke("Kids doctor in Defence tomorrow after 5 pm");
    assert.equal(kids.status, "ready");
    assert.equal(kids.filters.specialty, "pediatrician");
    const slots = store.listSlots(kids.filters);
    assert(slots.length > 0);
    assert(slots.every(slot => slot.specialty === "Pediatrician"));
    const before = calls;
    assert.equal((await invoke("I can't breathe in DHA")).status, "handoff");
    assert.equal((await invoke("How do I book?")).reason, "booking_help");
    assert.equal(calls, before);
    for (let i = calls; i < 40; i++) await invoke("Any appointment in DHA tomorrow");
    assert.equal(calls, 40);
    assert.equal((await invoke("Any appointment in DHA tomorrow")).status, "manual_search");
    assert.equal(calls, 40);
  } finally {
    store.close();
    globalThis.fetch = originalFetch;
    process.env = originalEnv;
  }
});
