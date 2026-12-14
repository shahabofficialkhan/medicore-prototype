/** Presentation contract for the scoped QA procedures. No authentication or SQL execution here. */
export const REPORT_TIME_ZONE = "Asia/Karachi";
const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: REPORT_TIME_ZONE, calendar: "gregory", numberingSystem: "latn",
  year: "numeric", month: "2-digit", day: "2-digit"
});

function localDateKey(ms: number): number {
  const parts = dayFormatter.formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value);
  return get("year") * 10000 + get("month") * 100 + get("day");
}

function firstLocalDaySecond(utcMidnight: number, key: number): number {
  // Search around calendar midnight using the IANA zone rather than the host timezone.
  let lo = utcMidnight / 1000 - 36 * 3600;
  let hi = utcMidnight / 1000 + 36 * 3600;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (localDateKey(mid * 1000) < key) lo = mid + 1;
    else hi = mid;
  }
  if (localDateKey(lo * 1000) !== key) throw new Error("Local reporting day is unavailable.");
  return lo * 1000;
}

function mysqlBoundary(ms: number): string {
  const iso = new Date(ms).toISOString();
  if (!/^[1-9]\d{3}-/.test(iso)) throw new Error("Reporting bounds exceed MySQL DATETIME range.");
  return iso.slice(0, 19).replace("T", " ") + ".000000";
}

/** Half-open UTC bounds for a local calendar day. Existing microsecond instants are not converted. */
export function karachiDayBounds(day: string): { lo: string; hi: string } {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) throw new Error("Expected YYYY-MM-DD reporting day.");
  const [y, m, d] = day.split("-").map(Number);
  const midnight = Date.UTC(y, m - 1, d);
  if (new Date(midnight).toISOString().slice(0, 10) !== day) throw new Error("Invalid reporting day.");
  const next = new Date(midnight + 86400000);
  const nextKey = next.getUTCFullYear() * 10000 + (next.getUTCMonth() + 1) * 100 + next.getUTCDate();
  return {
    lo: mysqlBoundary(firstLocalDaySecond(midnight, y * 10000 + m * 100 + d)),
    hi: mysqlBoundary(firstLocalDaySecond(next.getTime(), nextKey))
  };
}

export type HospitalOverview = {
  branches: string; departments: string; registeredPatients: string;
  currentDoctors: string; pendingAffiliations: string;
  bookingRecords: string; completedVisits: string; waiting: string;
};
export type BedAvailability = { wardCode: string; wardType: "GENERAL" | "ICU"; bedNumber: string; available: boolean };
export type WardCapacity = { wardCode: string; wardType: BedAvailability["wardType"]; beds: BedAvailability[]; occupied: number; available: number };
export type BedCapacity = { wards: WardCapacity[]; total: number; occupied: number; available: number };

function row(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid report row.");
  return value as Record<string, unknown>;
}
function count(value: unknown): string {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return String(value);
  if (typeof value === "string" && /^(0|[1-9]\d*)$/.test(value)) return value;
  throw new Error("Invalid or missing report count.");
}
function identifier(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || Array.from(value).length > 64) throw new Error("Invalid bed or ward identifier.");
  return value;
}
function availableFlag(value: unknown): boolean {
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  throw new Error("Invalid bed availability flag.");
}
function singleResultSet(result: unknown): unknown[] {
  if (!Array.isArray(result) || result.length !== 1 || !Array.isArray(result[0])) throw new Error("Unexpected report result sets.");
  return result[0];
}

/** hospital_overview: one row, organization-wide, period metrics by scheduled slot start. */
export function decodeHospitalOverview(result: unknown): HospitalOverview {
  const rows = singleResultSet(result);
  if (rows.length !== 1) throw new Error("Expected exactly one hospital overview row.");
  const r = row(rows[0]);
  const overview = {
    branches: count(r.BRANCHES), departments: count(r.DEPARTMENTS), registeredPatients: count(r.PATIENTS),
    currentDoctors: count(r.CURRENT_DOCTORS), pendingAffiliations: count(r.PENDING_AFFILIATIONS),
    bookingRecords: count(r.ALL_BOOKING_RECORDS), completedVisits: count(r.COMPLETIONS), waiting: count(r.WAITING)
  };
  if (BigInt(overview.completedVisits) + BigInt(overview.waiting) > BigInt(overview.bookingRecords)) {
    throw new Error("Hospital activity counts do not reconcile.");
  }
  return overview;
}

/** branch_beds: scoped result, one row per composite (ward, bed) key. No patient data. */
export function decodeBranchBeds(result: unknown): BedCapacity {
  const rows = singleResultSet(result);
  const wards = new Map<string, WardCapacity>();
  const keys = new Map<string, Set<string>>();
  let available = 0;
  for (const raw of rows) {
    const r = row(raw);
    const wardCode = identifier(r.WARD_CODE);
    const bedNumber = identifier(r.BED_NUMBER);
    const wardType = r.WARD_TYPE;
    if (wardType !== "GENERAL" && wardType !== "ICU") throw new Error("Invalid ward type.");
    const bed: BedAvailability = { wardCode, wardType, bedNumber, available: availableFlag(r.AVAILABLE) };
    let ward = wards.get(wardCode);
    if (!ward) {
      ward = { wardCode, wardType, beds: [], available: 0, occupied: 0 };
      wards.set(wardCode, ward);
      keys.set(wardCode, new Set());
    }
    if (ward.wardType !== wardType) throw new Error("Conflicting ward types.");
    const numbers = keys.get(wardCode)!;
    if (numbers.has(bedNumber)) throw new Error("Duplicate ward/bed key.");
    numbers.add(bedNumber);
    ward.beds.push(bed);
    if (bed.available) { ward.available++; available++; }
    else ward.occupied++;
  }
  return { wards: [...wards.values()], total: rows.length, occupied: rows.length - available, available };
}
