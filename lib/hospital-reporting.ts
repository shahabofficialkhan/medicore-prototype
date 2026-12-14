/** Presentation contract for the scoped QA procedures. This module does not authorize or execute SQL. */
export const REPORT_TIME_ZONE = "Asia/Karachi";

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: REPORT_TIME_ZONE,
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

function localDateKey(milliseconds: number): number {
  const parts = dayFormatter.formatToParts(new Date(milliseconds));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return get("year") * 10_000 + get("month") * 100 + get("day");
}

function firstLocalDaySecond(utcMidnight: number, key: number): number {
  let low = utcMidnight / 1000 - 36 * 3600;
  let high = utcMidnight / 1000 + 36 * 3600;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (localDateKey(middle * 1000) < key) low = middle + 1;
    else high = middle;
  }
  if (localDateKey(low * 1000) !== key) throw new Error("Local reporting day is unavailable.");
  return low * 1000;
}

function mysqlBoundary(milliseconds: number): string {
  const iso = new Date(milliseconds).toISOString();
  if (!/^[1-9]\d{3}-/.test(iso)) throw new Error("Reporting bounds exceed MySQL DATETIME range.");
  return `${iso.slice(0, 19).replace("T", " ")}.000000`;
}

/** Returns half-open UTC bounds for a local calendar day. */
export function karachiDayBounds(day: string): { lo: string; hi: string } {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) throw new Error("Expected YYYY-MM-DD reporting day.");
  const [year, month, date] = day.split("-").map(Number);
  const utcMidnight = Date.UTC(year, month - 1, date);
  if (new Date(utcMidnight).toISOString().slice(0, 10) !== day) {
    throw new Error("Invalid reporting day.");
  }
  const next = new Date(utcMidnight + 86_400_000);
  const nextKey = next.getUTCFullYear() * 10_000 + (next.getUTCMonth() + 1) * 100 + next.getUTCDate();
  return {
    lo: mysqlBoundary(firstLocalDaySecond(utcMidnight, year * 10_000 + month * 100 + date)),
    hi: mysqlBoundary(firstLocalDaySecond(next.getTime(), nextKey))
  };
}

export type HospitalOverview = {
  branches: string;
  departments: string;
  registeredPatients: string;
  currentDoctors: string;
  pendingAffiliations: string;
  bookingRecords: string;
  completedVisits: string;
  waiting: string;
};

export type BedAvailability = {
  wardCode: string;
  wardType: "GENERAL" | "ICU";
  bedNumber: string;
  available: boolean;
};

export type WardCapacity = {
  wardCode: string;
  wardType: BedAvailability["wardType"];
  beds: BedAvailability[];
  occupied: number;
  available: number;
};

export type BedCapacity = {
  wards: WardCapacity[];
  total: number;
  occupied: number;
  available: number;
};

function row(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid report row.");
  }
  return value as Record<string, unknown>;
}

function count(value: unknown): string {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return String(value);
  if (typeof value === "string" && /^(0|[1-9]\d*)$/.test(value)) return value;
  throw new Error("Invalid or missing report count.");
}

function identifier(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || Array.from(value).length > 64) {
    throw new Error("Invalid bed or ward identifier.");
  }
  return value;
}

function availableFlag(value: unknown): boolean {
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  throw new Error("Invalid bed availability flag.");
}

function singleResultSet(result: unknown): unknown[] {
  if (!Array.isArray(result) || result.length !== 1 || !Array.isArray(result[0])) {
    throw new Error("Unexpected report result sets.");
  }
  return result[0];
}

/** Decodes the one organization-wide row returned by hospital_overview. */
export function decodeHospitalOverview(result: unknown): HospitalOverview {
  const rows = singleResultSet(result);
  if (rows.length !== 1) throw new Error("Expected exactly one hospital overview row.");
  const values = row(rows[0]);
  const overview = {
    branches: count(values.BRANCHES),
    departments: count(values.DEPARTMENTS),
    registeredPatients: count(values.PATIENTS),
    currentDoctors: count(values.CURRENT_DOCTORS),
    pendingAffiliations: count(values.PENDING_AFFILIATIONS),
    bookingRecords: count(values.ALL_BOOKING_RECORDS),
    completedVisits: count(values.COMPLETIONS),
    waiting: count(values.WAITING)
  };
  if (BigInt(overview.completedVisits) + BigInt(overview.waiting) > BigInt(overview.bookingRecords)) {
    throw new Error("Hospital activity counts do not reconcile.");
  }
  return overview;
}

/** Decodes branch_beds without exposing patient identifiers. */
export function decodeBranchBeds(result: unknown): BedCapacity {
  const rows = singleResultSet(result);
  const wards = new Map<string, WardCapacity>();
  const bedNumbers = new Map<string, Set<string>>();
  let available = 0;

  for (const raw of rows) {
    const values = row(raw);
    const wardCode = identifier(values.WARD_CODE);
    const bedNumber = identifier(values.BED_NUMBER);
    const wardType = values.WARD_TYPE;
    if (wardType !== "GENERAL" && wardType !== "ICU") throw new Error("Invalid ward type.");

    const bed: BedAvailability = { wardCode, wardType, bedNumber, available: availableFlag(values.AVAILABLE) };
    let ward = wards.get(wardCode);
    if (!ward) {
      ward = { wardCode, wardType, beds: [], available: 0, occupied: 0 };
      wards.set(wardCode, ward);
      bedNumbers.set(wardCode, new Set());
    }
    if (ward.wardType !== wardType) throw new Error("Conflicting ward types.");
    const seen = bedNumbers.get(wardCode)!;
    if (seen.has(bedNumber)) throw new Error("Duplicate ward/bed key.");
    seen.add(bedNumber);

    ward.beds.push(bed);
    if (bed.available) {
      ward.available += 1;
      available += 1;
    } else {
      ward.occupied += 1;
    }
  }

  return { wards: [...wards.values()], total: rows.length, occupied: rows.length - available, available };
}
