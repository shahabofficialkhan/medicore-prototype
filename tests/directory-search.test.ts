import assert from "node:assert/strict";
import test from "node:test";
import { demoDirectoryEnabled, searchDoctors } from "../lib/directory-search.ts";

test("combines doctor, area, and specialty filters", () => {
  assert.deepEqual(
    searchDoctors({ doctorName: " AMINA ", area: "johar-town", specialty: "general-physician" })
      .map((doctor) => doctor.key),
    ["amina"]
  );
  assert.equal(searchDoctors({ doctorName: "amina", area: "dha", specialty: "general-physician" }).length, 0);
});

test("rejects unsupported demo modes and unknown filters", () => {
  assert.equal(searchDoctors({ mode: "online" }).length, 0);
  assert.equal(searchDoctors({ area: "unknown" }).length, 0);
  assert.ok(searchDoctors({ mode: "in-person" }).length > 0);
});

test("demo directories are disabled for MySQL, unconfigured, and production modes", () => {
  assert.equal(demoDirectoryEnabled({ SWCARE_DB_DRIVER: "mysql" }), false);
  assert.equal(demoDirectoryEnabled({}), false);
  assert.equal(demoDirectoryEnabled({ SWCARE_DB_DRIVER: "sqlite", NODE_ENV: "production" }), false);
  assert.equal(demoDirectoryEnabled({ SWCARE_DB_DRIVER: "sqlite", NODE_ENV: "development" }), true);
});
