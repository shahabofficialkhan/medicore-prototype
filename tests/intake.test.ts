import assert from "node:assert/strict";
import test from "node:test";
import { processIntake, getPKTDate, isClinicalInquiry, parseTime } from "../lib/intake.ts";

test("extracts structured scheduling filters from clear natural language request", () => {
  const fixedNow = new Date("2026-11-22T09:00:00+05:00");
  const result = processIntake(
    { message: "General physician near Johar Town today after 5 p.m." },
    fixedNow
  );

  assert.equal(result.status, "ready");
  assert.equal(result.mode, "simulated");
  if (result.status !== "ready") return;

  assert.equal(result.filters.area, "johar-town");
  assert.equal(result.filters.specialty, "general-physician");
  assert.equal(result.filters.date, "2026-11-22");
  assert.equal(result.filters.after, "17:00");
  assert.match(result.summary, /General Physician/);
  assert.match(result.summary, /Johar Town/);
});

test("returns clarify when area is missing and no areaPreference is given", () => {
  const result = processIntake({ message: "General physician today after 5 p.m." });
  assert.equal(result.status, "clarify");
  if (result.status !== "clarify") return;
  assert.equal(result.missingField, "area");
  assert.match(result.message, /Which area in Lahore/);
});

test("uses areaPreference when area is omitted from message", () => {
  const fixedNow = new Date("2026-11-22T09:00:00+05:00");
  const result = processIntake(
    { message: "Need a dermatologist tomorrow after 6pm", areaPreference: "gulberg" },
    fixedNow
  );

  assert.equal(result.status, "ready");
  if (result.status !== "ready") return;
  assert.equal(result.filters.area, "gulberg");
  assert.equal(result.filters.specialty, "dermatologist");
  assert.equal(result.filters.date, "2026-11-23");
  assert.equal(result.filters.after, "18:00");
});

test("routes clinical inquiry to care-team handoff without medical advice", () => {
  const queries = [
    "I have severe chest pain and trouble breathing",
    "Can you prescribe antibiotics for a bad cough?",
    "What causes sharp abdominal pain?",
    "Is this rash an emergency infection?"
  ];

  for (const q of queries) {
    assert.equal(isClinicalInquiry(q), true, `Expected "${q}" to be clinical inquiry`);
    const result = processIntake({ message: q });
    assert.equal(result.status, "handoff");
    if (result.status === "handoff") {
      assert.match(result.message, /cannot provide medical advice/i);
      assert.match(result.message, /emergency/i);
    }
  }
});

test("returns manual_search when AI is unavailable or input is unparseable", () => {
  // Test unparseable
  const gibberish = processIntake({ message: "??!!$$$@@@" });
  assert.equal(gibberish.status, "manual_search");

  // Test MEDICORE_AI_UNAVAILABLE env var
  const prev = process.env.MEDICORE_AI_UNAVAILABLE;
  try {
    process.env.MEDICORE_AI_UNAVAILABLE = "true";
    const unavail = processIntake({ message: "General physician near Johar Town today" });
    assert.equal(unavail.status, "manual_search");
    assert.match(unavail.message, /unavailable/i);
  } finally {
    process.env.MEDICORE_AI_UNAVAILABLE = prev;
  }
});

test("resolves relative dates and times correctly against PKT clock", () => {
  const fixedNow = new Date("2026-11-22T12:00:00+05:00");

  assert.equal(getPKTDate(fixedNow, 0), "2026-11-22");
  assert.equal(getPKTDate(fixedNow, 1), "2026-11-23");
  assert.equal(getPKTDate(fixedNow, 2), "2026-11-24");

  assert.equal(parseTime("after 5 p.m."), "17:00");
  assert.equal(parseTime("5:30 pm"), "17:30");
  assert.equal(parseTime("after 6pm"), "18:00");
  assert.equal(parseTime("9:00 am"), "09:00");
  assert.equal(parseTime("evening"), "17:00");
  assert.equal(parseTime("morning"), "09:00");
});

test("clarifies an unsupported before-time request instead of treating it as after", () => {
  for (const message of [
    "General physician in Johar Town before 6pm",
    "General physician in Johar Town before this evening",
    "General physician in Johar Town no later than 6pm"
  ]) {
    const result = processIntake({ message });
    assert.equal(result.status, "clarify", `Expected clarification for ${message}`);
    if (result.status !== "clarify") continue;
    assert.equal(result.missingField, "time");
    assert.match(result.message, /after a time/i);
  }
});

test("clarifies an invalid complete time token instead of truncating it", () => {
  for (const message of [
    "General physician in Johar Town after 25:30",
    "General physician in Johar Town after 17:30:99"
  ]) {
    const result = processIntake({ message });
    assert.equal(result.status, "clarify", `Expected clarification for ${message}`);
    if (result.status !== "clarify") continue;
    assert.equal(result.missingField, "time");
    assert.match(result.message, /valid appointment time/i);
  }
});

test("clarifies when more than one supported area is present", () => {
  const result = processIntake({ message: "General physician in Johar Town or Gulberg" });
  assert.equal(result.status, "clarify");
  if (result.status !== "clarify") return;
  assert.equal(result.missingField, "area");
  assert.match(result.message, /choose one area/i);
});

test("routes straight and curly apostrophe breathing emergencies to handoff", () => {
  for (const message of ["I can't breathe in Johar Town", "I can’t breathe in Johar Town"]) {
    const result = processIntake({ message });
    assert.equal(result.status, "handoff", `Expected handoff for ${message}`);
    assert.equal("filters" in result, false);
  }
});
