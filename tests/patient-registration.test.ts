import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { POST } from "../app/api/patient/route.ts";
import { getPatientStore } from "../lib/patient-store.ts";

process.env.SWCARE_DB_DRIVER = "sqlite";

test("patient registration rejects blank contact and accepts a nonblank contact", async () => {
  const directory = mkdtempSync(join(tmpdir(), "swcare-registration-"));
  const previousPath = process.env.MEDICORE_DATABASE_PATH;
  process.env.MEDICORE_DATABASE_PATH = join(directory, "demo.sqlite");
  const store = getPatientStore();
  const register = (contact: string) => POST(new Request("http://localhost/api/patient", {
    method: "POST",
    body: JSON.stringify({
      action: "register", name: "Demo Patient", email: "demo@example.test",
      contact, password: "demo", dateOfBirth: "1990-01-01", sex: "female"
    })
  }));

  try {
    for (const contact of ["", " \t\n "]) {
      const response = await register(contact);
      assert.equal(response.status, 400);
      assert.equal(response.headers.get("Set-Cookie"), null);
    }
    const response = await register(" 03000000000 ");
    assert.equal(response.status, 200);
    assert.equal((await response.json()).profile.contact, "03000000000");
  } finally {
    store.close();
    if (previousPath === undefined) delete process.env.MEDICORE_DATABASE_PATH;
    else process.env.MEDICORE_DATABASE_PATH = previousPath;
    rmSync(directory, { recursive: true, force: true });
  }
});
