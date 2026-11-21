import assert from "node:assert/strict";
import test from "node:test";
import { schedulingIntake } from "../lib/live-intake.ts";

test("opt-in extraction validates model output and preserves local safety and defaults", async () => {
  const original = { ...process.env };
  const now = new Date("2030-06-01T09:00:00+05:00");
  const request = { message: "General physician in DHA tomorrow after 5 pm" };
  let calls = 0;
  let output: unknown = { area: "dha", specialty: "general-physician", doctorName: null, date: "2030-06-02", after: "17:00" };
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
    for (const value of [{ area: "unknown" }, { ...output as object, after: "25:30" }, { ...output as object, date: "2030-02-30" }]) {
      output = value;
      assert.equal((await schedulingIntake(request, now, send)).status, "manual_search");
    }
    const refused: typeof fetch = async () => Response.json({ status: "completed", output: [{ content: [{ type: "refusal" }] }] });
    assert.equal((await schedulingIntake(request, now, refused)).status, "manual_search");
    const timeout: typeof fetch = async () => { throw new DOMException("Timed out", "TimeoutError"); };
    assert.equal((await schedulingIntake(request, now, timeout)).status, "manual_search");
    const forbidden: typeof fetch = async () => { throw new Error("model must not be called"); };
    const before = calls;
    assert.equal((await schedulingIntake({ message: "I can't breathe in DHA" }, now, send)).status, "handoff");
    assert.equal(calls, before);
    assert.equal((await schedulingIntake({ message: "How do I book?" }, now, forbidden)).status, "manual_search");
  } finally {
    process.env = original;
  }
});
