type Validation<T> =
  | { ok: true; filters: T; error?: never }
  | { ok: false; filters?: never; error: string };

export type MysqlDoctorDirectoryFilters = {
  doctorCode?: string;
  city?: string;
  name?: string;
  specialty?: string;
  mode?: "ONLINE" | "IN_PERSON";
};

export type MysqlHospitalDirectoryFilters = {
  hospitalCode?: string;
  city?: string;
  name?: string;
};

function optionalText(
  params: URLSearchParams,
  key: string,
  maxLength: number
): { value?: string; error?: string } {
  const raw = params.get(key);
  if (raw === null) return {};
  const value = raw.trim();
  if (!value) return { error: `${key} cannot be blank.` };
  if (value.length > maxLength) return { error: `${key} must be ${maxLength} characters or fewer.` };
  return { value };
}

export function validateMysqlDoctorDirectoryFilters(
  params: URLSearchParams
): Validation<MysqlDoctorDirectoryFilters> {
  const doctorCode = optionalText(params, "doctorId", 64);
  if (doctorCode.error) return { ok: false, error: doctorCode.error };
  const city = optionalText(params, "city", 255);
  if (city.error) return { ok: false, error: city.error };
  const name = optionalText(params, "doctorName", 255);
  if (name.error) return { ok: false, error: name.error };
  const specialty = optionalText(params, "specialty", 255);
  if (specialty.error) return { ok: false, error: specialty.error };

  const modeValue = params.get("mode")?.trim().toLocaleUpperCase();
  if (modeValue && modeValue !== "ONLINE" && modeValue !== "IN_PERSON") {
    return { ok: false, error: "mode must be ONLINE or IN_PERSON." };
  }
  const mode = modeValue === "ONLINE" || modeValue === "IN_PERSON" ? modeValue : undefined;
  if (city.value && mode === "ONLINE") {
    return { ok: false, error: "Online directory search does not accept a city filter." };
  }

  return {
    ok: true,
    filters: {
      doctorCode: doctorCode.value,
      city: city.value,
      name: name.value,
      specialty: specialty.value,
      mode
    }
  };
}

export function validateMysqlHospitalDirectoryFilters(
  params: URLSearchParams
): Validation<MysqlHospitalDirectoryFilters> {
  const hospitalCode = optionalText(params, "hospitalId", 64);
  if (hospitalCode.error) return { ok: false, error: hospitalCode.error };
  const city = optionalText(params, "city", 255);
  if (city.error) return { ok: false, error: city.error };
  const name = optionalText(params, "name", 255);
  if (name.error) return { ok: false, error: name.error };
  return {
    ok: true,
    filters: {
      hospitalCode: hospitalCode.value,
      city: city.value,
      name: name.value
    }
  };
}
