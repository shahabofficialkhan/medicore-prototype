import type { SlotFilters } from "./booking-store.ts";

type FilterValidation =
  | { ok: true; filters: SlotFilters; error?: never }
  | { ok: false; filters?: never; error: string };

function validCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function validTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function optionalValue(searchParams: URLSearchParams, name: "doctorName" | "specialty"): { value?: string; error?: string } {
  const value = searchParams.get(name);
  if (value === null) return { value: undefined };
  const trimmed = value.trim();
  return trimmed ? { value: trimmed } : { error: `${name} cannot be blank.` };
}

export function validateSlotFilters(searchParams: URLSearchParams): FilterValidation {
  const area = searchParams.get("area")?.trim();
  if (!area) return { ok: false, error: "An area is required." };

  const date = searchParams.get("date");
  if (date !== null && !validCalendarDate(date)) {
    return { ok: false, error: "date must be a real calendar date using YYYY-MM-DD." };
  }
  const after = searchParams.get("after");
  if (after !== null && !validTime(after)) {
    return { ok: false, error: "after must use a valid 24-hour HH:MM time." };
  }
  const doctorName = optionalValue(searchParams, "doctorName");
  if (doctorName.error) return { ok: false, error: doctorName.error };
  const specialty = optionalValue(searchParams, "specialty");
  if (specialty.error) return { ok: false, error: specialty.error };

  return {
    ok: true,
    filters: {
      area,
      date: date ?? undefined,
      after: after ?? undefined,
      doctorName: doctorName.value,
      specialty: specialty.value
    }
  };
}

export function validateMysqlSlotFilters(searchParams: URLSearchParams): FilterValidation {
  const city = searchParams.get("city")?.trim().toLocaleLowerCase();
  if (city !== "lahore") {
    return { ok: false, error: "MySQL slot search is available for the Lahore city area only." };
  }

  const compatibleParams = new URLSearchParams(searchParams);
  compatibleParams.delete("city");
  compatibleParams.set("area", "lahore");
  const validation = validateSlotFilters(compatibleParams);
  if (!validation.ok) return validation;

  for (const name of ["doctorName", "specialty"] as const) {
    if ((validation.filters[name]?.length ?? 0) > 255) {
      return { ok: false, error: `${name} must be 255 characters or fewer.` };
    }
  }
  return validation;
}
