import type { SlotFilters } from "./booking-store.ts";

type FilterValidation<T> =
  | { ok: true; filters: T; error?: never }
  | { ok: false; filters?: never; error: string };

export type MysqlSlotFilters = {
  city?: string;
  date?: string;
  after?: string;
  doctorName?: string;
  specialty?: string;
  mode: "ONLINE" | "IN_PERSON";
  locationId?: string;
};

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

export function validateSlotFilters(searchParams: URLSearchParams): FilterValidation<SlotFilters> {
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

export function validateMysqlSlotFilters(searchParams: URLSearchParams): FilterValidation<MysqlSlotFilters> {
  if (searchParams.has("area")) {
    return { ok: false, error: "area is not supported in MySQL mode; use city." };
  }
  const cityValue = searchParams.get("city");
  const city = cityValue === null ? undefined : cityValue.trim();
  if (cityValue !== null && (!city || city.length > 255)) {
    return { ok: false, error: "city must contain 1 to 255 characters." };
  }

  const modeValue = searchParams.get("mode")?.trim().toLocaleUpperCase() ?? "IN_PERSON";
  if (modeValue !== "ONLINE" && modeValue !== "IN_PERSON") {
    return { ok: false, error: "mode must be ONLINE or IN_PERSON." };
  }
  const locationValue = searchParams.get("locationId");
  const locationId = locationValue === null ? undefined : locationValue.trim();
  if (locationValue !== null && (!locationId || locationId.length > 64)) {
    return { ok: false, error: "locationId must contain 1 to 64 characters." };
  }
  if (modeValue === "ONLINE" && (city !== undefined || locationId !== undefined)) {
    return { ok: false, error: "Online search does not accept a city or location filter." };
  }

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
  if ((doctorName.value?.length ?? 0) > 255) {
    return { ok: false, error: "doctorName must be 255 characters or fewer." };
  }
  if ((specialty.value?.length ?? 0) > 255) {
    return { ok: false, error: "specialty must be 255 characters or fewer." };
  }

  return {
    ok: true,
    filters: {
      city,
      date: date ?? undefined,
      after: after ?? undefined,
      doctorName: doctorName.value,
      specialty: specialty.value,
      mode: modeValue,
      locationId
    }
  };
}
