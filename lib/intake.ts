import { validateSlotFilters } from "./slot-filters.ts";

export type IntakeRequest = {
  message: string;
  areaPreference?: string;
  simulated?: boolean;
};

export type ExtractedFilters = {
  area: string;
  date?: string;
  after?: string;
  specialty?: string;
  doctorName?: string;
};

export type IntakeResponse =
  | {
      status: "ready";
      mode: "live" | "simulated";
      filters: ExtractedFilters;
      summary: string;
    }
  | {
      status: "clarify";
      mode: "live" | "simulated";
      message: string;
      missingField?: "area" | "date" | "time";
    }
  | {
      status: "handoff";
      mode: "live" | "simulated";
      message: string;
    }
  | {
      status: "manual_search";
      mode: "live" | "simulated";
      message: string;
    };

export function getPKTDate(now: Date = new Date(), offsetDays = 0): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const val = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const midnightUtc = Date.UTC(Number(val("year")), Number(val("month")) - 1, Number(val("day")) + offsetDays);
  const target = new Date(midnightUtc);
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, "0")}-${String(target.getUTCDate()).padStart(2, "0")}`;
}

export function getPKTTime(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const val = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${val("hour")}:${val("minute")}`;
}

const CLINICAL_TRIGGERS = [
  /\b(?:chest pain|heart attack|angina)\b/i,
  /\b(?:shortness of breath|difficulty breathing|breathless)\b/i,
  /\b(?:can(?:'|’)?t breathe|cannot breathe|can(?:'|’)?t catch (?:my )?breath)\b/i,
  /\b(?:severe pain|excruciating|unbearable pain)\b/i,
  /\b(?:stroke|numbness|paralysis|slurred speech)\b/i,
  /\b(?:heavy bleeding|hemorrhage|vomiting blood)\b/i,
  /\b(?:fever|cough|vomiting|nausea|diarrhea)\b/i,
  /\b(?:rash|infection|swelling|wound|lump)\b/i,
  /\b(?:diagnos[ei]s?|what causes|do i have|could it be)\b/i,
  /\b(?:prescribe|prescription|antibiotic|dosage|painkiller|medicine recommendation)\b/i,
  /\b(?:emergency|urgent medical|ambulance|casualty)\b/i
];

export function isClinicalInquiry(message: string): boolean {
  return CLINICAL_TRIGGERS.some((regex) => regex.test(message));
}

export function parseArea(text: string, preference?: string): string | undefined {
  const areas = parseAreas(text);
  if (areas.length === 1) return areas[0];
  if (areas.length > 1) return undefined;
  if (preference) {
    const prefLower = preference.toLowerCase().trim();
    if (prefLower === "johar-town" || prefLower.includes("johar")) return "johar-town";
    if (prefLower === "gulberg") return "gulberg";
  }
  return undefined;
}

export function parseAreas(text: string): string[] {
  const lower = text.toLowerCase();
  const areas: string[] = [];
  if (lower.includes("johar town") || lower.includes("johar-town") || /\bjohar\b/.test(lower)) {
    areas.push("johar-town");
  }
  if (/\bgulberg\b/.test(lower)) areas.push("gulberg");
  return areas;
}

export function parseSpecialty(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (
    lower.includes("general physician") ||
    lower.includes("general practitioner") ||
    lower.includes("physician") ||
    lower.includes("family doctor") ||
    lower.includes("gp") ||
    lower.includes("general")
  ) {
    return "general-physician";
  }
  if (
    lower.includes("dermatologist") ||
    lower.includes("skin specialist") ||
    lower.includes("skin doctor") ||
    lower.includes("dermatology")
  ) {
    return "dermatologist";
  }
  return undefined;
}

export function parseDoctor(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (lower.includes("amina")) return "Dr. Amina Example";
  if (lower.includes("bilal")) return "Dr. Bilal Example";
  return undefined;
}

export function parseRelativeDate(text: string, now: Date = new Date()): string | undefined {
  const lower = text.toLowerCase();

  // Match explicit YYYY-MM-DD
  const isoMatch = /\b(\d{4}-\d{2}-\d{2})\b/.exec(text);
  if (isoMatch) return isoMatch[1];

  if (lower.includes("day after tomorrow")) {
    return getPKTDate(now, 2);
  }
  if (lower.includes("tomorrow")) {
    return getPKTDate(now, 1);
  }
  if (lower.includes("today") || lower.includes("tonight") || lower.includes("this afternoon") || lower.includes("this evening")) {
    return getPKTDate(now, 0);
  }

  // Weekdays
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const currentWeekday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Karachi", weekday: "long" }).format(now).toLowerCase();
  const currentIndex = days.indexOf(currentWeekday);

  for (let i = 0; i < days.length; i++) {
    if (lower.includes(days[i])) {
      let offset = i - currentIndex;
      if (offset <= 0) offset += 7; // Next occurrence
      return getPKTDate(now, offset);
    }
  }

  return undefined;
}

type TimeParse = { time?: string; issue?: "unsupported_direction" | "invalid_time" };

function parseSchedulingTime(text: string): TimeParse {
  const upperBoundTime = "(?:\\d{1,2}(?::\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?)|\\d{1,2}:\\d{2}|(?:this\\s+)?(?:morning|afternoon|evening|tonight))";
  if (new RegExp(`\\b(?:before|no\\s+later\\s+than)\\s+${upperBoundTime}\\b`, "i").test(text)) {
    return { issue: "unsupported_direction" };
  }

  if (/\b(?:after\s+)?\d{1,2}:\d{2}:\d{2}\b/i.test(text)) {
    return { issue: "invalid_time" };
  }

  // Match complete tokens so `25:30` is not shortened to `5:30`.
  const twelveHourMatch = /\b(?:after\s+)?(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)\b/i.exec(text);
  if (twelveHourMatch) {
    let hour = Number(twelveHourMatch[1]);
    const minute = twelveHourMatch[2] ? Number(twelveHourMatch[2]) : 0;
    if (hour < 1 || hour > 12 || minute > 59) return { issue: "invalid_time" };
    const isPm = twelveHourMatch[3].toLowerCase().startsWith("p");
    if (isPm && hour < 12) hour += 12;
    if (!isPm && hour === 12) hour = 0;
    return { time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` };
  }

  const militaryMatch = /\b(?:after\s+)?(\d{1,2}):(\d{2})(?!:\d)\b/.exec(text);
  if (militaryMatch) {
    const hour = Number(militaryMatch[1]);
    const minute = Number(militaryMatch[2]);
    if (hour > 23 || minute > 59) return { issue: "invalid_time" };
    return { time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` };
  }

  const lower = text.toLowerCase();
  if (lower.includes("morning")) return { time: "09:00" };
  if (lower.includes("afternoon")) return { time: "14:00" };
  if (lower.includes("evening") || lower.includes("tonight")) return { time: "17:00" };

  return {};
}

export function parseTime(text: string): string | undefined {
  return parseSchedulingTime(text).time;
}

export function processIntake(request: IntakeRequest, now: Date = new Date()): IntakeResponse {
  // Check if AI is explicitly set as unavailable via environment
  if (process.env.MEDICORE_AI_UNAVAILABLE === "true") {
    return {
      status: "manual_search",
      mode: "simulated",
      message: "AI scheduling intake is currently unavailable. Choose the area and time below to search manually."
    };
  }

  const message = request.message.trim();
  if (!message || message.length < 2) {
    return {
      status: "manual_search",
      mode: "simulated",
      message: "Please describe what appointment you are looking for, or search manually below."
    };
  }

  // Requirement 2: Clinical Boundary check
  if (isClinicalInquiry(message)) {
    return {
      status: "handoff",
      mode: "simulated",
      message:
        "MediCore is a scheduling tool and cannot provide medical advice, diagnosis, or triage. For severe, acute, or emergency symptoms, please visit the nearest hospital or emergency room immediately. We can help connect you with a clinic for an administrative booking if you need an in-person consultation."
    };
  }

  // Ambiguous input check: Gibberish or unparseable
  if (/^[^a-zA-Z0-9]+$/.test(message) || message.length > 500) {
    return {
      status: "manual_search",
      mode: "simulated",
      message: "We could not understand your request. Choose the area and time below to search manually."
    };
  }

  // Extract scheduling parameters
  const explicitAreas = parseAreas(message);
  if (explicitAreas.length > 1) {
    return {
      status: "clarify",
      mode: "simulated",
      missingField: "area",
      message: "Please choose one area to search: Johar Town or Gulberg."
    };
  }

  const parsedTime = parseSchedulingTime(message);
  if (parsedTime.issue === "unsupported_direction") {
    return {
      status: "clarify",
      mode: "simulated",
      missingField: "time",
      message: "MediCore can search for appointments after a time. Choose a time after which you are available, or use manual search below."
    };
  }
  if (parsedTime.issue === "invalid_time") {
    return {
      status: "clarify",
      mode: "simulated",
      missingField: "time",
      message: "Please enter a valid appointment time, for example after 5 p.m., or use manual search below."
    };
  }

  const area = parseArea(message, request.areaPreference);
  const specialty = parseSpecialty(message);
  const doctorName = parseDoctor(message);
  const date = parseRelativeDate(message, now);
  const after = parsedTime.time;

  // If no scheduling parameters at all could be found, fallback to manual search
  if (!area && !specialty && !doctorName && !date && !after) {
    return {
      status: "manual_search",
      mode: "simulated",
      message: "We could not identify any scheduling details in your request. Choose your area and time below to search manually."
    };
  }

  // Missing Area but other scheduling intent detected -> Clarification state
  if (!area) {
    return {
      status: "clarify",
      mode: "simulated",
      missingField: "area",
      message: "Which area in Lahore should I search? For example, Johar Town or Gulberg."
    };
  }

  // Validate extracted filters using the server validator
  const searchParams = new URLSearchParams();
  searchParams.set("area", area);
  if (date) searchParams.set("date", date);
  if (after) searchParams.set("after", after);
  if (specialty) searchParams.set("specialty", specialty);
  if (doctorName) searchParams.set("doctorName", doctorName);

  const validation = validateSlotFilters(searchParams);
  if (!validation.ok) {
    return {
      status: "clarify",
      mode: "simulated",
      message: `Please clarify your request: ${validation.error}`
    };
  }

  // Successful structured extraction
  const summaryParts: string[] = [];
  if (specialty) summaryParts.push(specialty === "general-physician" ? "General Physician" : "Dermatologist");
  else if (doctorName) summaryParts.push(doctorName);
  else summaryParts.push("Appointment");

  summaryParts.push(`near ${area === "johar-town" ? "Johar Town" : "Gulberg"}`);
  if (date) summaryParts.push(`on ${date}`);
  if (after) summaryParts.push(`after ${after} PKT`);

  return {
    status: "ready",
    mode: "simulated",
    filters: validation.filters,
    summary: summaryParts.join(" ")
  };
}
