import assert from "node:assert/strict";
import test from "node:test";
import { schedulingIntake } from "../lib/live-intake.ts";

test("opt-in extraction validates model output and preserves local safety and defaults", async () => {
  const original = { ...process.env };
  const now = new Date("2030-06-01T09:00:00+05:00");
  const request = { message: "General physician in DHA tomorrow after 5 pm" };
  let calls = 0;
  const valid = { area: "dha", specialty: "general-physician", doctorName: null, date: "2030-06-02", after: "17:00" };
  let output: unknown = valid;
  const send: typeof fetch = async (_url, init) => {
    calls++;
    const body = JSON.parse(String(init?.body));
    assert.equal(body.store, false);
    assert.equal(body.text.format.strict, true);
    assert(init?.signal);
    return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(output) }] }] });
  };
  try {
    delete process.env.MEDICORE_INTAKE_MODE;
    assert.equal((await schedulingIntake(request, now, send)).mode, "simulated");
    assert.equal(calls, 0);
    process.env.MEDICORE_INTAKE_MODE = "openai";
    delete process.env.OPENAI_API_KEY;
    assert.equal((await schedulingIntake(request, now, send)).status, "manual_search");
    process.env.OPENAI_API_KEY = "fictional-test-key";
    assert.equal((await schedulingIntake(request, now, send)).mode, "live");
    for (const value of [{ ...valid, area: "unknown" }, { ...valid, after: "25:30" }, { ...valid, date: "2030-02-30" }]) {
      output = value;
      assert.equal((await schedulingIntake(request, now, send)).status, "manual_search");
    }
    const refused: typeof fetch = async () => Response.json({ status: "completed", output: [{ content: [{ type: "refusal" }] }] });
    assert.equal((await schedulingIntake(request, now, refused)).status, "manual_search");
    const timeout: typeof fetch = async () => { throw new DOMException("Timed out", "TimeoutError"); };
    assert.equal((await schedulingIntake(request, now, timeout)).status, "manual_search");
    const before = calls;
    assert.equal((await schedulingIntake({ message: "I can't breathe in DHA" }, now, send)).status, "handoff");
    assert.equal(calls, before);
    assert.equal((await schedulingIntake({ message: "How do I book?" }, now, send)).status, "manual_search");
    assert.equal(calls, before);
    output = { ...valid, specialty: "pediatrician" };
    const kids = await schedulingIntake({ message: "kids doctor in Defence tomorrow after 5 pm" }, now, send);
    assert.equal(kids.status, "ready");
    if (kids.status === "ready") assert.equal(kids.filters.specialty, "pediatrician");
    assert.equal((await schedulingIntake(request, now, send)).status, "manual_search");
    for (let i = 0; i < 40; i++) await schedulingIntake(request, now, send);
    const exhausted = calls;
    assert.equal((await schedulingIntake(request, now, send)).status, "manual_search");
    assert.equal(calls, exhausted);
  } finally {
    process.env = original;
  }
});
