import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatUtcToKarachi,
  isAdminRole,
  isDoctorRole,
  isReceptionRole,
  mapBedsResponse,
  mapOverviewResponse,
  todayKarachiDate
} from "../lib/staff-client.ts";

describe("SWCare Staff Dashboard Client Helpers", () => {
  it("maps hospital overview API response to HospitalOverviewPanel props", () => {
    const mapped = mapOverviewResponse({
      branches: 2,
      departments: 4,
      patients: 120,
      currentDoctors: 14,
      pendingAffiliations: 1,
      bookingRecords: 25,
      completions: 18,
      waiting: 3
    });
    assert.deepEqual(mapped, {
      branches: "2",
      departments: "4",
      registeredPatients: "120",
      currentDoctors: "14",
      pendingAffiliations: "1",
      bookingRecords: "25",
      completedVisits: "18",
      waiting: "3"
    });
  });

  it("maps branch beds API response into grouped ward capacities", () => {
    const mapped = mapBedsResponse([
      { wardCode: "W1", wardType: "GENERAL", bedNumber: "04", available: true },
      { wardCode: "W1", wardType: "GENERAL", bedNumber: "07", available: false },
      { wardCode: "ICU1", wardType: "ICU", bedNumber: "02", available: true }
    ]);
    assert.equal(mapped.total, 3);
    assert.equal(mapped.available, 2);
    assert.equal(mapped.occupied, 1);
    assert.equal(mapped.wards.length, 2);
    assert.equal(mapped.wards[0].wardCode, "W1");
    assert.equal(mapped.wards[0].available, 1);
    assert.equal(mapped.wards[0].occupied, 1);
  });

  it("enforces strict role helpers without mixing doctor and hospital roles", () => {
    assert.equal(isDoctorRole("DOCTOR"), true);
    assert.equal(isDoctorRole("PROFESSIONAL"), true);
    assert.equal(isDoctorRole("RECEPTIONIST"), false);

    assert.equal(isAdminRole("ADMINISTRATOR"), true);
    assert.equal(isAdminRole("RECEPTIONIST"), false);

    assert.equal(isReceptionRole("RECEPTIONIST"), true);
    assert.equal(isReceptionRole("ADMINISTRATOR"), false);
  });

  it("formats UTC timestamps in Asia/Karachi and produces YYYY-MM-DD PKT dates", () => {
    assert.match(todayKarachiDate(), /^\d{4}-\d{2}-\d{2}$/);
    const formatted = formatUtcToKarachi("2026-12-14 05:00:00");
    assert.notEqual(formatted, "—");
    assert.equal(formatUtcToKarachi(null), "—");
  });
});
