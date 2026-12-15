import type { BedAvailability, BedCapacity, HospitalOverview, WardCapacity } from "./hospital-reporting.ts";

export type StaffRole = "DOCTOR" | "PROFESSIONAL" | "ADMINISTRATOR" | "RECEPTIONIST" | "STAFF";

export type StaffSession = {
  role: StaffRole;
  personCode: string;
  hospitalCode?: string | null;
  branchCode?: string | null;
};

export type StaffAppointment = {
  reference: string;
  patientCode: string;
  doctorCode: string;
  startsAt: string;
  mode: string;
  outcome: string;
  arrivalTime: string | null;
};

export type StaffOverviewResponse = {
  branches: string | number;
  departments: string | number;
  patients: string | number;
  currentDoctors: string | number;
  pendingAffiliations: string | number;
  bookingRecords: string | number;
  completions: string | number;
  waiting: string | number;
};

export type StaffBedRow = {
  wardCode: string;
  wardType: "GENERAL" | "ICU";
  bedNumber: string;
  available: boolean;
};

export type StaffStayMovement = {
  stayReference?: string;
  movementCode?: string;
  patientCode?: string;
  wardCode?: string;
  bedNumber?: string;
  doctorCode?: string;
  enteredAt?: string;
  exitedAt?: string | null;
  [key: string]: unknown;
};

export class StaffApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "StaffApiError";
    this.code = code;
    this.status = status;
  }
}

export function todayKarachiDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

export function formatUtcToKarachi(value: string | null | undefined): string {
  if (!value) return "—";
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(parsed);
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const code = typeof body?.error?.code === "string" ? body.error.code : `HTTP_${response.status}`;
    const message =
      typeof body?.error?.message === "string"
        ? body.error.message
        : response.status === 401
          ? "Sign in with your staff or clinician credentials."
          : response.status === 403
            ? "You do not have permission for this action."
            : response.status === 404
              ? "Requested record or endpoint is unavailable."
              : "Request could not be completed.";
    throw new StaffApiError(code, message, response.status);
  }
  return body as T;
}

export function isDoctorRole(role: string | undefined | null): boolean {
  const r = (role ?? "").toUpperCase();
  return r === "DOCTOR" || r === "PROFESSIONAL";
}

export function isAdminRole(role: string | undefined | null): boolean {
  return (role ?? "").toUpperCase() === "ADMINISTRATOR";
}

export function isReceptionRole(role: string | undefined | null): boolean {
  return (role ?? "").toUpperCase() === "RECEPTIONIST";
}

export function mapOverviewResponse(raw: StaffOverviewResponse): HospitalOverview {
  return {
    branches: String(raw.branches ?? 0),
    departments: String(raw.departments ?? 0),
    registeredPatients: String(raw.patients ?? 0),
    currentDoctors: String(raw.currentDoctors ?? 0),
    pendingAffiliations: String(raw.pendingAffiliations ?? 0),
    bookingRecords: String(raw.bookingRecords ?? 0),
    completedVisits: String(raw.completions ?? 0),
    waiting: String(raw.waiting ?? 0)
  };
}

export function mapBedsResponse(beds: StaffBedRow[]): BedCapacity {
  const wards = new Map<string, WardCapacity>();
  let available = 0;
  for (const row of beds) {
    const item: BedAvailability = {
      wardCode: row.wardCode,
      wardType: row.wardType,
      bedNumber: row.bedNumber,
      available: Boolean(row.available)
    };
    let ward = wards.get(row.wardCode);
    if (!ward) {
      ward = { wardCode: row.wardCode, wardType: row.wardType, beds: [], available: 0, occupied: 0 };
      wards.set(row.wardCode, ward);
    }
    ward.beds.push(item);
    if (item.available) {
      ward.available += 1;
      available += 1;
    } else {
      ward.occupied += 1;
    }
  }
  return {
    wards: [...wards.values()],
    total: beds.length,
    occupied: beds.length - available,
    available
  };
}

export const staffApi = {
  getSession: () => requestJson<StaffSession>("/api/staff/session"),
  login: (login: string, password: string) =>
    requestJson<StaffSession>("/api/staff/login", {
      method: "POST",
      body: JSON.stringify({ login, password })
    }),
  logout: () =>
    requestJson<{ ok: boolean }>("/api/staff/logout", {
      method: "POST",
      body: JSON.stringify({})
    }),
  getAppointments: (params: { branch?: string; date?: string }) => {
    const query = new URLSearchParams();
    if (params.branch) query.set("branch", params.branch);
    if (params.date) query.set("date", params.date);
    return requestJson<{ appointments: StaffAppointment[] }>(`/api/staff/appointments?${query.toString()}`);
  },
  checkIn: (reference: string) =>
    requestJson<{ reference: string; outcome: string; arrivalTime: string }>(
      `/api/staff/appointments/${encodeURIComponent(reference)}/check-in`,
      { method: "POST", body: JSON.stringify({}) }
    ),
  startConsultation: (input: { visitCode: string; reference: string; complaint: string }) =>
    requestJson<{ visitCode: string; reference: string }>("/api/staff/consultations", {
      method: "POST",
      body: JSON.stringify(input)
    }),
  completeConsultation: (visitCode: string, plan: string) =>
    requestJson<{ visitCode: string; outcome: string; releaseState: string }>(
      `/api/staff/consultations/${encodeURIComponent(visitCode)}/complete`,
      { method: "POST", body: JSON.stringify({ plan }) }
    ),
  getHospitalOverview: (date: string) =>
    requestJson<StaffOverviewResponse>(`/api/staff/hospital/overview?date=${encodeURIComponent(date)}`),
  getBranchBeds: (branch: string) =>
    requestJson<{ beds: StaffBedRow[] }>(`/api/staff/branches/${encodeURIComponent(branch)}/beds`),
  getBranchStays: (branch: string, patient?: string) => {
    const query = patient ? `?patient=${encodeURIComponent(patient)}` : "";
    return requestJson<{ movements: StaffStayMovement[]; capacity: unknown[] }>(
      `/api/staff/branches/${encodeURIComponent(branch)}/stays${query}`
    );
  },
  admitPatient: (input: {
    stayReference: string;
    patientCode: string;
    branchCode: string;
    movementCode: string;
    wardCode: string;
    bedNumber: string;
    doctorCode: string;
    time: string;
  }) =>
    requestJson<{ stayReference: string }>("/api/staff/admissions", {
      method: "POST",
      body: JSON.stringify(input)
    }),
  transferPatient: (
    stay: string,
    input: { movementCode: string; wardCode: string; bedNumber: string; doctorCode: string; time: string }
  ) =>
    requestJson<{ stayReference: string }>(`/api/staff/admissions/${encodeURIComponent(stay)}/transfers`, {
      method: "POST",
      body: JSON.stringify(input)
    }),
  dischargePatient: (stay: string, input: { doctorCode: string; time: string }) =>
    requestJson<{ stayReference: string }>(`/api/staff/admissions/${encodeURIComponent(stay)}/discharge`, {
      method: "POST",
      body: JSON.stringify(input)
    })
};
