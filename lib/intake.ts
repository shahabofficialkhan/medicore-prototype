import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "./demo-catalog.ts";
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
      reason?: "booking_help";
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

function words(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function includesPhrase(query: string, phrase: string): boolean {
  return query.includes(` ${words(phrase)} `);
}

export function parseArea(text: string, preference?: string): string | undefined {
  const areas = parseAreas(text);
  if (areas.length === 1) return areas[0];
  const preferredAreas = preference ? parseAreas(preference) : [];
  return preferredAreas.length === 1 ? preferredAreas[0] : undefined;
}

export function parseAreas(text: string): string[] {
  const query = ` ${words(text)} `;
  return demoAreas
    .filter(({ label, aliases }) => [label, ...aliases].some((phrase) => includesPhrase(query, phrase)))
    .map(({ id }) => id);
}

export function parseSpecialty(text: string): string | undefined {
  const query = ` ${words(text)} `;
  const named = demoSpecialties.find(({ label }) => includesPhrase(query, label));
  if (named) return named.id;
  const specific = demoSpecialties.find(({ aliases }) =>
    aliases.some((phrase) => phrase !== "general" && phrase !== "physician" && includesPhrase(query, phrase))
  );
  if (specific) return specific.id;
  if (includesPhrase(query, "general") || includesPhrase(query, "physician")) return "general-physician";
}

export function parseDoctor(text: string): string | undefined {
  const query = ` ${words(text)} `;
  const provider = demoProviders.find(({ firstName }) => includesPhrase(query, firstName));
  return provider ? demoDoctorName(provider) : undefined;
}

const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function requestedDates(text: string, now: Date): string[] {
  const mentions = text.toLowerCase().match(/\b(?:\d{4}-\d{2}-\d{2}|day after tomorrow|tomorrow|today|tonight|this afternoon|this evening|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/g) ?? [];
  const currentDay = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi", weekday: "long"
  }).format(now).toLowerCase();
  const dates = mentions.map((mention) => {
    if (/^\d/.test(mention)) return mention;
    if (mention === "day after tomorrow") return getPKTDate(now, 2);
    if (mention === "tomorrow") return getPKTDate(now, 1);
    const weekdayIndex = weekdays.indexOf(mention);
    if (weekdayIndex === -1) return getPKTDate(now);
    const offset = weekdayIndex - weekdays.indexOf(currentDay);
    return getPKTDate(now, offset <= 0 ? offset + 7 : offset);
  });
  return [...new Set(dates)];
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

const bookingHelp = [
  {
    question: /\b(?:what (?:do|will) i need to book|how (?:do|can) i book|how to book)\b/i,
    answer: "Choose an area to see available appointments. A date, time, specialty and doctor name are optional. Select an open slot and look for the saved booking reference."
  },
  {
    question: /\b(?:where (?:is|do i find) my booking reference|how (?:do|can) i know (?:if )?my booking (?:is|was) confirmed)\b/i,
    answer: "The booking reference appears in the confirmation card after the slot is saved. Look for it in the same browser tab. If the booking is unconfirmed, use Retry booking to check it."
  },
  {
    question: /\b(?:what if (?:my|the|a) slot is taken|what if (?:there are )?no slots (?:are )?(?:open|available))\b/i,
    answer: "Choose another open time or change the date, time or specialty. If the list fails to refresh, use Search again to get current availability."
  }
];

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

  const help = bookingHelp.find(({ question }) => question.test(message));
  if (help) {
    return { status: "manual_search", mode: "simulated", reason: "booking_help", message: help.answer };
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
  const area = parseArea(message, request.areaPreference);
  if (explicitAreas.length > 1 && !area) {
    return {
      status: "clarify",
      mode: "simulated",
      missingField: "area",
      message: "You mentioned multiple areas. Choose one area to search."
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

  const dates = requestedDates(message, now);
  if (dates.length > 1) {
    return {
      status: "clarify",
      mode: "simulated",
      missingField: "date",
      message: "You mentioned multiple dates. Choose one date below or enter a single date in your request."
    };
  }

  const specialty = parseSpecialty(message);
  const doctorName = parseDoctor(message);
  const date = dates[0];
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
      message: "Which area in Lahore should I search? Choose one of the available areas below."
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
  const specialtyLabel = demoSpecialties.find(({ id }) => id === specialty)?.label;
  if (doctorName) summaryParts.push(doctorName);
  else if (specialtyLabel) summaryParts.push(specialtyLabel);
  else summaryParts.push("Appointment");

  summaryParts.push(`near ${demoAreas.find(({ id }) => id === area)?.label ?? area}`);
  if (date) summaryParts.push(`on ${date}`);
  if (after) summaryParts.push(`after ${after} PKT`);

  return {
    status: "ready",
    mode: "simulated",
    filters: validation.filters,
    summary: summaryParts.join(" ")
  };
}
