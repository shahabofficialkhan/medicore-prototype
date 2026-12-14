import assert from "node:assert/strict";
import test from "node:test";
import {
  canRestoreMysqlAttempt,
  validMysqlBookingReceipt
} from "../lib/mysql-booking-receipt.ts";

const receipt = {
  slotId: "S1",
  reference: "SW-R1",
  status: "confirmed",
  doctorName: "Fictional doctor",
  clinicName: "Fictional clinic",
  attendeeName: "Fictional patient",
  specialty: null,
  area: "Lahore",
  startsAt: "2026-12-15T10:00:00.123456Z",
  consultationFeePKR: null
};

test("validates saved MySQL receipts and recorded booking outcomes", () => {
  for (const status of ["confirmed", "cancelled", "replaced", "missed", "completed"]) {
    assert.equal(validMysqlBookingReceipt({ ...receipt, status }, "S1", "R1"), true);
  }
  assert.equal(validMysqlBookingReceipt({ ...receipt, consultationFeePKR: "1250.00" }, "S1", "R1"), true);
});

test("rejects mismatched references, malformed timestamps and incomplete receipts", () => {
  for (const value of [
    { ...receipt, reference: "SW-R2" },
    { ...receipt, slotId: "S2" },
    { ...receipt, attendeeName: "" },
    { ...receipt, status: "pending" },
    { ...receipt, startsAt: "2026-12-15T10:00:00+00:00" },
    { ...receipt, startsAt: "not a timestamp" },
    { ...receipt, consultationFeePKR: 1250 },
    null
  ]) {
    assert.equal(validMysqlBookingReceipt(value, "S1", "R1"), false);
  }
});

test("restores only well-formed booking attempts for the signed-in patient", () => {
  const attempt = { patientId: "P1", slotId: "S1", requestId: "R1" };
  assert.equal(canRestoreMysqlAttempt(attempt, "P1"), true);
  assert.equal(canRestoreMysqlAttempt(attempt, "P2"), false);
  assert.equal(canRestoreMysqlAttempt({ ...attempt, requestId: "" }, "P1"), false);
  assert.equal(canRestoreMysqlAttempt(null, "P1"), false);
});
