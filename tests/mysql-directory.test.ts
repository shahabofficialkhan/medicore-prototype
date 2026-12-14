import assert from "node:assert/strict";
import test from "node:test";
import { GET as getDoctors } from "../app/api/doctors/route.ts";
import { GET as getHospitals } from "../app/api/hospitals/route.ts";
import {
  validateMysqlDoctorDirectoryFilters,
  validateMysqlHospitalDirectoryFilters
} from "../lib/mysql-directory-filters.ts";
import { callRuntimeProcedure } from "../lib/mysql-client.ts";

test("validates recorded doctor search and rejects geographic online filters", () => {
  assert.deepEqual(
    validateMysqlDoctorDirectoryFilters(new URLSearchParams(
      "city=Karachi&doctorName=Dr%20Sana&specialty=Family%20Medicine&mode=IN_PERSON"
    )),
    {
      ok: true,
      filters: {
        doctorCode: undefined,
        city: "Karachi",
        name: "Dr Sana",
        specialty: "Family Medicine",
        mode: "IN_PERSON"
      }
    }
  );
  assert.equal(validateMysqlDoctorDirectoryFilters(new URLSearchParams("city=Lahore&mode=ONLINE")).ok, false);
  assert.equal(validateMysqlDoctorDirectoryFilters(new URLSearchParams(`doctorId=${"x".repeat(65)}`)).ok, false);
  assert.equal(validateMysqlDoctorDirectoryFilters(new URLSearchParams("specialty=%20")).ok, false);
});

test("validates hospital directory filters without exposing arbitrary parameters", () => {
  assert.deepEqual(
    validateMysqlHospitalDirectoryFilters(new URLSearchParams("hospitalId=H01&city=Lahore&name=Community")),
    {
      ok: true,
      filters: { hospitalCode: "H01", city: "Lahore", name: "Community" }
    }
  );
  assert.equal(validateMysqlHospitalDirectoryFilters(new URLSearchParams("city=%20")).ok, false);
  assert.equal(validateMysqlHospitalDirectoryFilters(new URLSearchParams(`name=${"x".repeat(256)}`)).ok, false);
});

test("directory routines are allowed only through the patient pool", async () => {
  await assert.rejects(
    callRuntimeProcedure("doctor", "app_patient_doctor_directory", []),
    /not granted to the doctor runtime pool/
  );
});

test("directory endpoints fail closed outside MySQL and reject invalid filters before querying", async () => {
  const previous = process.env.SWCARE_DB_DRIVER;
  try {
    delete process.env.SWCARE_DB_DRIVER;
    const unavailableDoctors = await getDoctors(new Request("http://localhost/api/doctors"));
    const unavailableHospitals = await getHospitals(new Request("http://localhost/api/hospitals"));
    assert.equal(unavailableDoctors.status, 503);
    assert.equal(unavailableHospitals.status, 503);

    process.env.SWCARE_DB_DRIVER = "mysql";
    const invalidDoctors = await getDoctors(new Request("http://localhost/api/doctors?mode=ONLINE&city=Lahore"));
    const invalidHospitals = await getHospitals(new Request("http://localhost/api/hospitals?city=%20"));
    assert.equal(invalidDoctors.status, 400);
    assert.equal(invalidHospitals.status, 400);
  } finally {
    if (previous === undefined) delete process.env.SWCARE_DB_DRIVER;
    else process.env.SWCARE_DB_DRIVER = previous;
  }
});
