import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "./demo-catalog.ts";
export function demoDirectoryEnabled(env: Readonly<Record<string,string|undefined>>) {
  return env.SWCARE_DB_DRIVER === "sqlite" && env.NODE_ENV !== "production";
}
export function searchDoctors(filters: { doctorName?: string; specialty?: string; area?: string; mode?: string }) {
  const name = (filters.doctorName ?? "").trim().toLowerCase();
  if ((filters.area && !demoAreas.some(a=>a.id===filters.area)) || (filters.specialty && !demoSpecialties.some(s=>s.id===filters.specialty)) || (filters.mode && filters.mode !== "in-person")) return [];
  return demoProviders.filter(d=>(!name || demoDoctorName(d).toLowerCase().includes(name)) && (!filters.area || d.area===filters.area) && (!filters.specialty || d.specialty===filters.specialty));
}
export function confirmedReceipt(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string,unknown>;
  return v.status === "confirmed" && typeof v.reference === "string" && v.reference.trim().length > 0;
}
