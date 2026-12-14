import assert from "node:assert/strict";
import test from "node:test";
import { karachiDayBounds, decodeHospitalOverview, decodeBranchBeds } from "../lib/hospital-reporting.ts";

const overview = { BRANCHES: "2", DEPARTMENTS: 1, PATIENTS: "9007199254740993", CURRENT_DOCTORS: 3,
  PENDING_AFFILIATIONS: 0, ALL_BOOKING_RECORDS: "8", COMPLETIONS: 2, WAITING: 1 };
const bed = (WARD_CODE: string, BED_NUMBER: string, AVAILABLE: unknown, WARD_TYPE = "GENERAL") =>
  ({ WARD_CODE, BED_NUMBER, AVAILABLE, WARD_TYPE });

test("Karachi day bounds are half-open UTC across month and year boundaries", () => {
  assert.deepEqual(karachiDayBounds("2026-12-14"), { lo: "2026-12-13 19:00:00.000000", hi: "2026-12-14 19:00:00.000000" });
  assert.deepEqual(karachiDayBounds("2027-01-01"), { lo: "2026-12-31 19:00:00.000000", hi: "2027-01-01 19:00:00.000000" });
  assert.equal(karachiDayBounds("2028-02-29").hi, karachiDayBounds("2028-03-01").lo);
});
test("reject invalid calendar dates and timestamp-shaped filters", () => {
  for (const invalid of ["2026-02-29", "2026-13-01", "2026-01-00", "2026-1-01", "2026-01-01T00:00:00Z", "0000-01-01"]) {
    assert.throws(() => karachiDayBounds(invalid));
  }
});
test("overview preserves large counts and verified zero", () => {
  const result = decodeHospitalOverview([[overview]]);
  assert.equal(result.registeredPatients, "9007199254740993");
  assert.equal(result.pendingAffiliations, "0");
  assert.equal(result.bookingRecords, "8");
});
test("overview rejects missing, malformed, unsafe and inconsistent counts", () => {
  for (const value of [null, undefined, -1, 0.5, "", "01", "1e3", Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => decodeHospitalOverview([[{ ...overview, BRANCHES: value }]]));
  }
  assert.throws(() => decodeHospitalOverview([[{ ...overview, WAITING: 7 }]]));
  for (const result of [null, [], [[]], [[overview, overview]], [[overview], []]]) assert.throws(() => decodeHospitalOverview(result));
});
test("branch bed totals preserve composite identifiers and count exact states", () => {
  const result = decodeBranchBeds([[bed("W1", "04", 0), bed("W1", "4", "1"), bed("ICU1", "04", 1, "ICU")]]);
  assert.deepEqual([result.total, result.available, result.occupied], [3, 2, 1]);
  assert.deepEqual(result.wards[0].beds.map(b => b.bedNumber), ["04", "4"]);
  assert.equal(result.wards[1].wardType, "ICU");
  assert.equal(result.wards[1].beds[0].available, true);
});
test("branch bed decoding rejects duplicate keys, contradictory ward types and ambiguous flags", () => {
  assert.throws(() => decodeBranchBeds([[bed("W1", "04", 1), bed("W1", "04", 0)]]));
  assert.throws(() => decodeBranchBeds([[bed("W1", "04", 1), bed("W1", "05", 1, "ICU")]]));
  for (const value of [null, undefined, 2, "false", false, "", "01"]) assert.throws(() => decodeBranchBeds([[bed("W1", "04", value)]]));
  assert.throws(() => decodeBranchBeds([[bed("W1", "04", 1, "UNKNOWN")]]));
  assert.throws(() => decodeBranchBeds([[bed("", "04", 1)]]));
});
test("empty scoped bed result is distinct from malformed response", () => {
  assert.deepEqual(decodeBranchBeds([[]]), { wards: [], total: 0, available: 0, occupied: 0 });
  assert.throws(() => decodeBranchBeds([]));
  assert.throws(() => decodeBranchBeds([[], []]));
});
