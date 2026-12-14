import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "./demo-catalog.ts";

export function demoDirectoryEnabled(environment: Readonly<Record<string, string | undefined>>): boolean {
  return environment.SWCARE_DB_DRIVER === "sqlite" && environment.NODE_ENV !== "production";
}

export function searchDoctors(filters: {
  doctorName?: string;
  specialty?: string;
  area?: string;
  mode?: string;
}) {
  const name = (filters.doctorName ?? "").trim().toLocaleLowerCase();
  if (
    (filters.area && !demoAreas.some((area) => area.id === filters.area))
    || (filters.specialty && !demoSpecialties.some((specialty) => specialty.id === filters.specialty))
    || (filters.mode && filters.mode !== "in-person")
  ) {
    return [];
  }

  return demoProviders.filter((doctor) =>
    (!name || demoDoctorName(doctor).toLocaleLowerCase().includes(name))
    && (!filters.area || doctor.area === filters.area)
    && (!filters.specialty || doctor.specialty === filters.specialty)
  );
}
