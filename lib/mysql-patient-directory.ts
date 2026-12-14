import "server-only";

import { callRuntimeProcedure } from "./mysql-client.ts";

type MysqlRow = Record<string, unknown>;

export type MysqlDoctorDirectoryEntry = {
  doctorId: string;
  professionalName: string;
  specialtyCode: string | null;
  specialtyTitle: string | null;
  consultationMode: "ONLINE" | "IN_PERSON";
  locationType: "ONLINE" | "PRACTICE" | "BRANCH";
  locationId: string | null;
  locationName: string;
  street: string | null;
  city: string | null;
  hospitalId: string | null;
  hospitalName: string | null;
  branchId: string | null;
  branchName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  unitId: string | null;
};

export type MysqlHospitalDirectoryEntry = {
  hospitalId: string;
  hospitalName: string;
  hospitalStreet: string;
  hospitalCity: string;
  hospitalPostalDetails: string;
  branchId: string | null;
  branchName: string | null;
  branchStreet: string | null;
  branchCity: string | null;
  branchPostalDetails: string | null;
  departmentId: string | null;
  departmentName: string | null;
  unitId: string | null;
  doctorId: string | null;
  professionalName: string | null;
  specialtyCode: string | null;
  specialtyTitle: string | null;
  affiliationArrangement: string | null;
  affiliationEffectiveFrom: string | null;
  affiliationEndsAt: string | null;
};

function stringField(row: MysqlRow, name: string): string {
  const value = row[name];
  if (typeof value !== "string") {
    throw new Error(`MySQL directory response is missing ${name}.`);
  }
  return value;
}

function nullableStringField(row: MysqlRow, name: string): string | null {
  const value = row[name];
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new Error(`MySQL directory response has an invalid ${name}.`);
  }
  return value;
}

function doctorEntry(row: MysqlRow): MysqlDoctorDirectoryEntry {
  const consultationMode = stringField(row, "consultationMode");
  const locationType = stringField(row, "locationType");
  if (consultationMode !== "ONLINE" && consultationMode !== "IN_PERSON") {
    throw new Error("MySQL directory response has an invalid consultationMode.");
  }
  if (locationType !== "ONLINE" && locationType !== "PRACTICE" && locationType !== "BRANCH") {
    throw new Error("MySQL directory response has an invalid locationType.");
  }
  return {
    doctorId: stringField(row, "doctorId"),
    professionalName: stringField(row, "professionalName"),
    specialtyCode: nullableStringField(row, "specialtyCode"),
    specialtyTitle: nullableStringField(row, "specialtyTitle"),
    consultationMode,
    locationType,
    locationId: nullableStringField(row, "locationId"),
    locationName: stringField(row, "locationName"),
    street: nullableStringField(row, "street"),
    city: nullableStringField(row, "city"),
    hospitalId: nullableStringField(row, "hospitalId"),
    hospitalName: nullableStringField(row, "hospitalName"),
    branchId: nullableStringField(row, "branchId"),
    branchName: nullableStringField(row, "branchName"),
    departmentId: nullableStringField(row, "departmentId"),
    departmentName: nullableStringField(row, "departmentName"),
    unitId: nullableStringField(row, "unitId")
  };
}

function hospitalEntry(row: MysqlRow): MysqlHospitalDirectoryEntry {
  return {
    hospitalId: stringField(row, "hospitalId"),
    hospitalName: stringField(row, "hospitalName"),
    hospitalStreet: stringField(row, "hospitalStreet"),
    hospitalCity: stringField(row, "hospitalCity"),
    hospitalPostalDetails: stringField(row, "hospitalPostalDetails"),
    branchId: nullableStringField(row, "branchId"),
    branchName: nullableStringField(row, "branchName"),
    branchStreet: nullableStringField(row, "branchStreet"),
    branchCity: nullableStringField(row, "branchCity"),
    branchPostalDetails: nullableStringField(row, "branchPostalDetails"),
    departmentId: nullableStringField(row, "departmentId"),
    departmentName: nullableStringField(row, "departmentName"),
    unitId: nullableStringField(row, "unitId"),
    doctorId: nullableStringField(row, "doctorId"),
    professionalName: nullableStringField(row, "professionalName"),
    specialtyCode: nullableStringField(row, "specialtyCode"),
    specialtyTitle: nullableStringField(row, "specialtyTitle"),
    affiliationArrangement: nullableStringField(row, "affiliationArrangement"),
    affiliationEffectiveFrom: nullableStringField(row, "affiliationEffectiveFrom"),
    affiliationEndsAt: nullableStringField(row, "affiliationEndsAt")
  };
}

export async function listMysqlDoctorDirectory(filters: {
  doctorCode?: string;
  city?: string;
  name?: string;
  specialty?: string;
  mode?: "ONLINE" | "IN_PERSON";
}): Promise<MysqlDoctorDirectoryEntry[]> {
  const resultSets = await callRuntimeProcedure("patient", "app_patient_doctor_directory", [
    filters.doctorCode ?? null,
    filters.city ?? null,
    filters.name ?? null,
    filters.specialty ?? null,
    filters.mode ?? null
  ]);
  return (resultSets[0] ?? []).map(doctorEntry);
}

export async function listMysqlHospitalDirectory(filters: {
  hospitalCode?: string;
  city?: string;
  name?: string;
}): Promise<MysqlHospitalDirectoryEntry[]> {
  const resultSets = await callRuntimeProcedure("patient", "app_patient_hospital_directory", [
    filters.hospitalCode ?? null,
    filters.city ?? null,
    filters.name ?? null
  ]);
  return (resultSets[0] ?? []).map(hospitalEntry);
}
