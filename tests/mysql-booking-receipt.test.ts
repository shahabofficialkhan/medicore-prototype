import assert from "node:assert/strict";
import test from "node:test";
import { validMysqlBookingReceipt, canRestoreMysqlAttempt } from "../lib/mysql-booking-receipt.ts";
const receipt = { slotId: "S1", reference: "SW-R1", status: "confirmed", doctorName: "Fixture doctor", clinicName: "Fixture clinic", attendeeName: "Fixture patient", specialty: null, area: "Lahore", startsAt: "2026-12-15T10:00:00Z", consultationFeePKR: null };
test("accepts committed receipt shape and recorded statuses", () => { for (const status of ["confirmed", "cancelled", "completed", "replaced", "missed"]) assert.equal(validMysqlBookingReceipt({...receipt,status}, "S1", "R1"), true); });
test("rejects wrong reference, slot and incomplete responses", () => { for (const value of [{...receipt,reference:"SW-R2"},{...receipt,slotId:"S2"},{...receipt,attendeeName:""},{...receipt,status:"pending"},{...receipt,startsAt:"bad"},{...receipt,consultationFeePKR:1500},null]) assert.equal(validMysqlBookingReceipt(value,"S1","R1"),false); });
test("accepts database decimal strings without inventing a fee", () => { assert.equal(validMysqlBookingReceipt({...receipt,consultationFeePKR:"1250.00"},"S1","R1"),true); });
test("restores only well-formed attempts owned by the current patient", () => { const a={patientId:"P1",slotId:"S1",requestId:"R1"}; assert.equal(canRestoreMysqlAttempt(a,"P1"),true); assert.equal(canRestoreMysqlAttempt(a,"P2"),false); assert.equal(canRestoreMysqlAttempt({...a,requestId:""},"P1"),false); assert.equal(canRestoreMysqlAttempt(null,"P1"),false); });
