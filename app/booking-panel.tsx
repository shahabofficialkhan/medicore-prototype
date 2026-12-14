"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { demoAreas, demoSpecialties, findDemoPractice } from "@/lib/demo-catalog";
import { canRestoreMysqlAttempt, validMysqlBookingReceipt } from "@/lib/mysql-booking-receipt";
import type { IntakeResponse } from "@/lib/intake";

type Slot = {
  slotId: string;
  doctorId?: string;
  doctorName: string;
  specialty: string | null;
  clinicName: string;
  area: string | null;
  consultationMode?: "ONLINE" | "IN_PERSON";
  locationId?: string | null;
  startsAt: string;
  consultationFeePKR: number | string | null;
};

type Booking = Slot & { status: string; reference: string; attendeeName: string; consultationFeePKR: number | string | null };

type Filters = {
  area: string;
  date: string;
  after: string;
  specialty: string;
  doctorName: string;
  mode?: string;
  locationId?: string;
  locationLabel?: string;
};

type BookingAttempt = {
  slotId: string;
  patientId: string;
  requestId: string;
  searchFilters?: Filters;
  recovery?: boolean;
  // Kept only for recovery of attempts saved by earlier demo versions.
  area?: string;
  doctorName?: string;
  startsAt?: string;
  clinicName?: string;
  specialty?: string;
};
type GuestDetails = { name: string; contact: string };
type Attendee = { type: "myself" | "someone_else"; fullName: string };
type PatientProfile = { id: string; name: string; email: string | null; contact: string | null };

class ApiError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

const initialFilters: Filters = { area: "johar-town", date: "", after: "", specialty: "", doctorName: "" };
const mysqlInitialFilters: Filters = { area: "Lahore", date: "", after: "", specialty: "", doctorName: "", mode: "IN_PERSON", locationId: "" };
const confirmationKey = "medicore-demo-confirmation";
const appointmentsKey = "swcare-demo-appointments";
const demoAttemptKey = "medicore-demo-booking-attempt";
const searchKey = "medicore-demo-last-search";
const slotPageSize = 12;

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  weekday: "short",
  day: "numeric",
  month: "short"
});
const timeFormatter = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  hour: "numeric",
  minute: "2-digit",
  hour12: true
});

function formatSlotTime(startsAt: string) {
  const date = new Date(startsAt);
  return `${dateFormatter.format(date)}, ${timeFormatter.format(date)} PKT`;
}

function formatSlotLocation(slot: Pick<Slot, "clinicName" | "area" | "consultationMode">) {
  if (slot.consultationMode === "ONLINE") return "Online consultation";
  return [slot.clinicName, slot.area].filter(Boolean).join(" · ") || "Location not recorded";
}

function formatConsultationFee(fee: number | string | null): string {
  if (fee === null) return "Fee not quoted";
  const value = String(fee);
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return "Fee unavailable";
  const [whole, fraction] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `PKR ${grouped}${fraction ? `.${fraction}` : ""}`;
}

function canonicalAreaId(value: string | undefined) {
  const normalized = value?.trim().toLocaleLowerCase();
  return demoAreas.find(({ id, label }) => id === normalized || label.toLocaleLowerCase() === normalized)?.id;
}

function readSession<T>(key: string): T | null {
  try {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

function writeSession(key: string, value: unknown) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Session storage may be unavailable in restricted environments.
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  if (response.ok) return response.json() as Promise<T>;
  const body = await response.json().catch(() => null);
  throw new ApiError(body?.error?.message || "SWCare could not complete this request.", body?.error?.code);
}

export function BookingPanel({ compact = false, mysqlMode = false, presetFilters, presetSlotId }: { compact?: boolean; mysqlMode?: boolean; presetFilters?: Partial<Filters>; presetSlotId?: string }) {
  const defaultFilters = mysqlMode ? mysqlInitialFilters : initialFilters;
  const attemptKey = mysqlMode ? "swcare-mysql-booking-attempt" : demoAttemptKey;
  function saveAttempt(attempt: BookingAttempt | null) {
    writeSession(
      attemptKey,
      mysqlMode && attempt
        ? { slotId: attempt.slotId, requestId: attempt.requestId, patientId: attempt.patientId, recovery: true }
        : attempt
    );
  }
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsTruncated, setSlotsTruncated] = useState(false);
  const [visibleSlots, setVisibleSlots] = useState(slotPageSize);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Booking[]>([]);
  const [appointmentsListOpen, setAppointmentsListOpen] = useState(false);
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState<"search" | "book" | "intake" | null>(null);
  const [pendingSlotId, setPendingSlotId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [unresolvedAttempt, setUnresolvedAttempt] = useState<BookingAttempt | null>(null);
  const [conflictEmpty, setConflictEmpty] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [guest, setGuest] = useState<GuestDetails>({ name: "", contact: "" });
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [attendeeChosen, setAttendeeChosen] = useState(false);
  const [attendeeType, setAttendeeType] = useState<Attendee["type"]>("myself");
  const [attendeeName, setAttendeeName] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [homeExpanded, setHomeExpanded] = useState(
    !compact || Boolean(presetSlotId) || Boolean(presetFilters && Object.values(presetFilters).some(Boolean))
  );
  const [chatDoctor, setChatDoctor] = useState<string | null>(null);
  const [homeConfirmation, setHomeConfirmation] = useState("");

  // AI Intake State
  const [intakeMessage, setIntakeMessage] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [intakeResult, setIntakeResult] = useState<IntakeResponse | null>(null);

  const activeRequest = useRef(false);
  const presetSelectionPending = useRef(Boolean(presetSlotId));
  const lastSearch = useRef<Filters | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const unresolvedHeading = useRef<HTMLHeadingElement>(null);
  const receiptTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void fetch("/api/patient", { cache: "no-store" }).then((response) => response.json()).then((data) => {
      if (data.signedIn && data.profile) {
        setPatientProfile(data.profile as PatientProfile);
        if (mysqlMode) {
          const pending = readSession<BookingAttempt>(attemptKey);
          if (pending && canRestoreMysqlAttempt(pending, data.profile.id)) {
            setUnresolvedAttempt({
              slotId: pending.slotId,
              requestId: pending.requestId,
              patientId: pending.patientId,
              recovery: true
            });
            setNotice("An earlier booking needs verification. Select Retry booking to check its saved status.");
          }
        }
        const visits = (data.visits ?? []) as Array<Booking & { feePKR?: number | string | null }>;
        setUpcomingAppointments(visits.filter((visit) => visit.status === "confirmed" && Date.parse(visit.startsAt) >= Date.now()).map((visit) => ({ ...visit, consultationFeePKR: visit.consultationFeePKR ?? visit.feePKR ?? null })));
      } else if (!mysqlMode) {
        if (!readSession<string>("swcare-guest-patient")) writeSession("swcare-guest-patient", `guest-${crypto.randomUUID()}`);
        const guestAppointments = readSession<Booking[]>(appointmentsKey) ?? [];
        const savedBooking = readSession<Booking>(confirmationKey);
        const restored = guestAppointments.length ? guestAppointments : savedBooking ? [savedBooking] : [];
        setUpcomingAppointments(restored.filter((visit) => visit.status === "confirmed" && Date.parse(visit.startsAt) >= Date.now()));
      }
    }).catch(() => {
      if (!mysqlMode && !readSession<string>("swcare-guest-patient")) {
        writeSession("swcare-guest-patient", `guest-${crypto.randomUUID()}`);
      }
    }).finally(() => setProfileLoading(false));
    if (!mysqlMode) {
      const savedBooking = readSession<Booking>(confirmationKey);
      if (savedBooking) setBooking(savedBooking);
    }

    const savedSearch = mysqlMode ? null : readSession<Filters>(searchKey);
    if (presetFilters && Object.keys(presetFilters).length) {
      const safePreset: Partial<Filters> = {};
      const presetNames = mysqlMode
        ? ["area", "date", "after", "specialty", "doctorName", "mode", "locationId", "locationLabel"] as const
        : ["area", "date", "after", "specialty", "doctorName"] as const;
      for (const name of presetNames) {
        if (typeof presetFilters[name] === "string") safePreset[name] = presetFilters[name];
      }
      const seeded = { ...defaultFilters, ...safePreset };
      lastSearch.current = seeded;
      setFilters(seeded);
      if (!mysqlMode) writeSession(searchKey, seeded);
      if ((!mysqlMode && (presetSlotId || seeded.doctorName)) || (mysqlMode && (seeded.doctorName || seeded.specialty || seeded.locationId))) {
        void fetchSlots(seeded).catch(() => setNotice("That selected time is unavailable now. Search again for current options."));
      }
    } else if (savedSearch) {
      lastSearch.current = savedSearch;
      setFilters(savedSearch);
    }

    const savedAttempt = mysqlMode ? null : readSession<BookingAttempt>(attemptKey);
    if (savedAttempt) {
      setUnresolvedAttempt(savedAttempt);
      setNotice("You have an unconfirmed booking attempt. Select Retry booking to verify its status.");
    }
  }, []);

  function updateFilter(name: keyof Filters, value: string) {
    setFilters((previous) => ({ ...previous, [name]: value }));
  }

  async function fetchSlots(searchFilters: Filters): Promise<Slot[]> {
    const savedSearch = mysqlMode
      ? searchFilters
      : { ...searchFilters, area: canonicalAreaId(searchFilters.area) ?? searchFilters.area };
    const query = new URLSearchParams();
    if (mysqlMode) {
      query.set("mode", savedSearch.mode === "ONLINE" ? "ONLINE" : "IN_PERSON");
      if (savedSearch.mode !== "ONLINE" && savedSearch.area.trim()) query.set("city", savedSearch.area.trim());
      if (savedSearch.mode !== "ONLINE" && savedSearch.locationId?.trim()) query.set("locationId", savedSearch.locationId.trim());
      for (const name of ["date", "after", "doctorName", "specialty"] as const) {
        const value = savedSearch[name];
        if (value.trim()) query.set(name, value.trim());
      }
    } else {
      for (const [name, value] of Object.entries(savedSearch)) {
        if (value.trim()) query.set(name, value.trim());
      }
    }
    const response = await fetch(`/api/slots?${query}`, { cache: "no-store" });
    const data = await readResponse<{ slots: Slot[]; truncated?: boolean }>(response);
    setSlots(data.slots);
    setSlotsTruncated(data.truncated === true);
    setVisibleSlots(slotPageSize);
    if (!mysqlMode && presetSelectionPending.current && presetSlotId) {
      const chosen = data.slots.find((slot) => slot.slotId === presetSlotId);
      if (chosen) { setSelectedSlot(chosen); setReviewing(false); setAttendeeType("myself"); setAttendeeName(""); setGuest({ name: "", contact: "" }); }
      presetSelectionPending.current = false;
    }
    lastSearch.current = savedSearch;
    if (!mysqlMode) writeSession(searchKey, savedSearch);
    return data.slots;
  }

  async function searchManually(searchFilters: Filters) {
    if (activeRequest.current) return;
    activeRequest.current = true;
    setBusy("search");
    setNotice("");
    setConflictEmpty(false);
    setRefreshFailed(false);
    setSlots(null);
    setSelectedSlot(null);
    setReviewing(false);
    try {
      await fetchSlots(searchFilters);
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : "Search is temporarily unavailable. Try again.");
    } finally {
      activeRequest.current = false;
      setBusy(null);
    }
  }

  function completeBooking(saved: Booking, slotId: string) {
    const confirmed = saved.status === "confirmed";
    const upcoming = confirmed && Date.parse(saved.startsAt) >= Date.now();
    const statusLabel = saved.status.replace(/_/g, " ");
    setBooking(saved);
    setUpcomingAppointments((previous) => {
      const next = [
        ...previous.filter((item) => item.reference !== saved.reference && item.status === "confirmed" && Date.parse(item.startsAt) >= Date.now()),
        ...(upcoming ? [saved] : [])
      ];
      if (!mysqlMode && !patientProfile) writeSession(appointmentsKey, next);
      return next;
    });
    setAppointmentsListOpen(false);
    setReceiptBooking(saved);
    setReceiptOpen(mysqlMode || !upcoming);
    setSelectedSlot(null);
    setGuest({ name: "", contact: "" });
    setAttendeeName(""); setAttendeeType("myself"); setReviewing(false); setIntakeMessage(""); setIntakeResult(null);
    setFilters(defaultFilters); setSlots(null);
    setNotice(confirmed
      ? mysqlMode ? "Your appointment is saved. Open Appointments to view the receipt." : "Your demo appointment is saved. Open Appointments to view the receipt."
      : `This saved booking is currently ${statusLabel}. Open Appointments to view the receipt.`);
    if (!mysqlMode) writeSession(confirmationKey, saved);
    setUnresolvedAttempt(null);
    saveAttempt(null);
    setSlots((current) => current?.filter((slot) => slot.slotId !== slotId) ?? null);
    if (compact) {
      setChatDoctor(null);
      setHomeExpanded(false);
      setHomeConfirmation(confirmed
        ? "Your appointment is confirmed. Open Appointments to view the reference."
        : `This saved booking is ${statusLabel}. Open Appointments to view the reference.`);
    }
    requestAnimationFrame(() => receiptTrigger.current?.focus());
  }

  function openAppointments() {
    if (upcomingAppointments.length === 1) {
      setReceiptBooking(upcomingAppointments[0]);
      setReceiptOpen(true);
      requestAnimationFrame(() => confirmationHeading.current?.focus());
      return;
    }
    setReceiptOpen(false);
    setAppointmentsListOpen((open) => !open);
  }

  async function recheckBookingStatus(attempt: BookingAttempt): Promise<Booking | null> {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slotId: attempt.slotId,
        requestId: attempt.requestId,
        patientId: attempt.patientId,
        statusOnly: true
      })
    });
    try {
      const saved = await readResponse<Booking>(response);
      if (mysqlMode) {
        if (!validMysqlBookingReceipt(saved, attempt.slotId, attempt.requestId)) {
          throw new Error("The returned MySQL booking receipt did not match this saved request.");
        }
        return saved;
      }
      return saved.status === "confirmed" && saved.reference ? saved : null;
    } catch (error) {
      if (error instanceof ApiError && error.code === "BOOKING_NOT_FOUND") return null;
      throw error;
    }
  }

  async function runIntake(messageOverride?: string, areaPreference?: string) {
    const text = (messageOverride ?? (compact && areaPreference ? sentMessage : intakeMessage)).trim();
    if (!text || activeRequest.current) return;
    if (mysqlMode) {
      if (compact && !areaPreference) {
        setSentMessage(text);
        setIntakeMessage("");
      }
      setNotice("AI intake is not connected to MySQL search. Review the city-level filters below; the entered preferences were not interpreted.");
      setHomeExpanded(true);
      await searchManually(mysqlInitialFilters);
      return;
    }
    if (compact && !areaPreference) {
      setSentMessage(text);
      setIntakeMessage("");
    }

    activeRequest.current = true;
    setBusy("intake");
    setNotice("");
    setIntakeResult(null);
    setSlots(null);
    setSelectedSlot(null);
    setConflictEmpty(false);
    setRefreshFailed(false);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          areaPreference
        })
      });

      if (!response.ok) {
        throw new Error("Intake service error");
      }

      const result = (await response.json()) as IntakeResponse;
      setIntakeResult(result);

      if (result.status === "ready") {
        const nextFilters: Filters = {
          area: result.filters.area,
          date: result.filters.date ?? "",
          after: result.filters.after ?? "",
          specialty: result.filters.specialty ?? "",
          doctorName: result.filters.doctorName ?? ""
        };
        setFilters(nextFilters);
        await fetchSlots(nextFilters);
      } else {
        setNotice(result.message);
      }
    } catch {
      setIntakeResult({
        status: "manual_search",
        mode: "simulated",
        message: "AI scheduling intake is currently unavailable. Please try your request again."
      });
      setNotice("AI scheduling intake is currently unavailable. Please try your request again.");
    } finally {
      activeRequest.current = false;
      setBusy(null);
    }
  }

  async function book(slotId: string, isRetry = false, guestDetails?: GuestDetails, attendee?: Attendee) {
    if (activeRequest.current) return;
    if (mysqlMode && (!patientProfile || (unresolvedAttempt && unresolvedAttempt.patientId !== patientProfile.id))) {
      setNotice("Sign in with the patient account that owns this booking attempt.");
      return;
    }

    // Requirement: Protect unresolved attempt from being silently replaced by a different slot selection.
    if (unresolvedAttempt && unresolvedAttempt.slotId !== slotId && !isRetry) {
      setNotice(
        `You have an unconfirmed booking attempt for ${
          unresolvedAttempt.doctorName ? unresolvedAttempt.doctorName : "an earlier appointment"
        }. Select Retry booking to check its status, or discard it to choose another slot.`
      );
      requestAnimationFrame(() => unresolvedHeading.current?.focus());
      return;
    }

    activeRequest.current = true;
    setBusy("book");
    setPendingSlotId(slotId);
    setNotice("");
    setConflictEmpty(false);
    setRefreshFailed(false);

    const retryAttempt = unresolvedAttempt && (unresolvedAttempt.slotId === slotId || isRetry)
      ? unresolvedAttempt
      : undefined;
    const selectedSlotForAttempt = slots?.find((s) => s.slotId === slotId);
    const currentSearch = lastSearch.current ?? filters;
    const attempt: BookingAttempt = retryAttempt ?? {
        slotId,
        patientId: patientProfile?.id ?? readSession<string>("swcare-guest-patient") ?? `guest-${crypto.randomUUID()}`,
        requestId: crypto.randomUUID(),
        searchFilters: {
          ...currentSearch,
          area: mysqlMode ? currentSearch.area : canonicalAreaId(currentSearch.area) ?? defaultFilters.area
        },
        area: mysqlMode ? currentSearch.area : canonicalAreaId(currentSearch.area),
        doctorName: selectedSlotForAttempt?.doctorName,
        startsAt: selectedSlotForAttempt?.startsAt,
        clinicName: selectedSlotForAttempt?.clinicName,
        specialty: selectedSlotForAttempt?.specialty ?? undefined
      };
    if (!retryAttempt) {
        saveAttempt(attempt);
    }

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotId: attempt.slotId,
          requestId: attempt.requestId,
          patientId: attempt.patientId,
          ...(!mysqlMode && guestDetails ? { guest: guestDetails } : {}),
          ...(!mysqlMode && attendee ? { attendee } : {}),
          ...(isRetry ? { statusOnly: true } : {})
        })
      });

      const saved = await readResponse<Booking>(response);
      if (mysqlMode
        ? !validMysqlBookingReceipt(saved, attempt.slotId, attempt.requestId)
        : !saved.status || !saved.reference) {
        throw new Error("Unexpected booking response");
      }

      completeBooking(saved, slotId);
    } catch (error) {
      if (error instanceof ApiError && error.code === "SLOT_UNAVAILABLE") {
        setSelectedSlot(null);
        setUnresolvedAttempt(null);
        saveAttempt(null);
        setSlots((current) => current?.filter((s) => s.slotId !== slotId) ?? null);

        const searchToRefresh = lastSearch.current ?? filters;
        try {
          const refreshedSlots = await fetchSlots(searchToRefresh);
          if (refreshedSlots.length > 0) {
            setNotice("That appointment was just taken by another patient. Choose another available time below.");
            setConflictEmpty(false);
          } else {
            setConflictEmpty(true);
            setNotice("That appointment was taken by another patient. No open appointments match your search. Try changing your filters.");
          }
        } catch {
          setRefreshFailed(true);
          setNotice("That appointment was taken, but refreshing available slots failed. Search again to refresh available times.");
        }
      } else if (error instanceof ApiError && error.code === "REQUEST_ID_CONFLICT") {
        if (attempt.recovery) {
          try {
            const saved = await recheckBookingStatus(attempt);
            if (saved) {
              completeBooking(saved, attempt.slotId);
              return;
            }
          } catch {
            // Keep the recovery attempt available when its status cannot be verified.
          }
          setUnresolvedAttempt(attempt);
          saveAttempt(attempt);
          setNotice("This request may have been saved with earlier details. Retry status or discard this attempt before choosing another time.");
          requestAnimationFrame(() => unresolvedHeading.current?.focus());
        } else {
          setUnresolvedAttempt(null);
          saveAttempt(null);
          setNotice("This booking request expired. Choose an appointment again to continue.");
        }
      } else if (error instanceof ApiError && error.code === "BOOKING_NOT_FOUND") {
        const recoveryAttempt = { ...attempt, recovery: true };
        setUnresolvedAttempt(recoveryAttempt);
        saveAttempt(recoveryAttempt);
        const originalSearch = attempt.searchFilters ?? lastSearch.current ?? filters;
        const searchToRecover = {
          ...originalSearch,
          area: mysqlMode
            ? originalSearch.area
            : canonicalAreaId(originalSearch.area) ?? canonicalAreaId(attempt.area) ?? defaultFilters.area
        };
        try {
          const refreshedSlots = await fetchSlots(searchToRecover);
          const retrySlot = refreshedSlots.find((slot) => slot.slotId === attempt.slotId);
          if (!retrySlot) {
            const saved = await recheckBookingStatus(recoveryAttempt);
            if (saved) {
              completeBooking(saved, attempt.slotId);
              return;
            }
            setSelectedSlot(null);
            setNotice("This appointment no longer appears open. Its booking status is still unresolved; retry status or discard this attempt.");
            requestAnimationFrame(() => unresolvedHeading.current?.focus());
            return;
          }
          setFilters(searchToRecover);
          setSelectedSlot(retrySlot);
          setReviewing(mysqlMode && Boolean(patientProfile));
          setGuest({ name: "", contact: "" });
          setAttendeeName(""); setAttendeeType("myself");
          setNotice(mysqlMode
            ? "This booking was not saved. Confirm again to retry the same request safely."
            : "This booking was not saved. Re-enter guest details to confirm it with the same request.");
        } catch {
          setRefreshFailed(true);
          setNotice("This booking was not saved, but SWCare could not recheck the appointment. Retry status or search again.");
        }
      } else if (error instanceof ApiError && error.code === "INVALID_INPUT") {
        if (attempt.recovery) {
          setUnresolvedAttempt(attempt);
          saveAttempt(attempt);
        } else {
          setUnresolvedAttempt(null);
          saveAttempt(null);
        }
        setNotice(mysqlMode
          ? "The booking request was invalid. Select an available slot and try again."
          : "Please correct your guest name and phone number or email, then confirm again.");
      } else {
        setUnresolvedAttempt(attempt);
        saveAttempt(attempt);
        setNotice("SWCare could not verify whether your booking was saved. Retry to check its status.");
        requestAnimationFrame(() => unresolvedHeading.current?.focus());
      }
    } finally {
      activeRequest.current = false;
      setBusy(null);
      setPendingSlotId(null);
    }
  }

  function selectSlot(slot: Slot) {
    if (unresolvedAttempt && unresolvedAttempt.slotId !== slot.slotId) {
      setNotice("Resolve the pending booking attempt before choosing another slot.");
      return;
    }
    setSelectedSlot(slot);
    setAttendeeChosen(mysqlMode && Boolean(patientProfile));
    setGuest(patientProfile ? { name: patientProfile.name, contact: patientProfile.contact || patientProfile.email || "" } : { name: "", contact: "" });
    setAttendeeName(""); setAttendeeType("myself"); setReviewing(mysqlMode && Boolean(patientProfile));
    setNotice("");
  }

  function chooseAttendee(type: Attendee["type"]) {
    setAttendeeType(type);
    setAttendeeChosen(true);
    if (!patientProfile) return;
    const savedContact = patientProfile.contact?.trim() ?? "";
    const phone = savedContact.includes("@") ? "" : savedContact;
    setGuest({ name: patientProfile.name, contact: type === "myself" ? phone : savedContact || patientProfile.email || "" });
    if (type === "myself" && phone) setReviewing(true);
  }

  async function confirmGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSlot) return;
    const details = { name: guest.name.trim(), contact: guest.contact.trim() };
    if (!details.name || !details.contact) {
      setNotice("Enter your name and one phone number or email to confirm this demo appointment.");
      return;
    }
    if (attendeeType === "someone_else" && attendeeName.trim().length < 2) {
      setNotice("Enter the attendee’s name before reviewing the appointment."); return;
    }
    setReviewing(true);
  }

  async function confirmReviewedBooking() {
    if (!selectedSlot) return;
    await book(
      selectedSlot.slotId,
      false,
      mysqlMode ? undefined : { name: guest.name.trim(), contact: guest.contact.trim() },
      mysqlMode ? undefined : {
        type: attendeeType,
        fullName: attendeeType === "myself" ? guest.name.trim() : attendeeName.trim()
      }
    );
  }

  function discardAttempt() {
    setUnresolvedAttempt(null);
    saveAttempt(null);
    setNotice("Previous booking attempt discarded. You can now select another appointment.");
  }

  async function retryLastSearch() {
    if (activeRequest.current) return;
    activeRequest.current = true;
    setBusy("search");
    setNotice("");
    setConflictEmpty(false);
    setRefreshFailed(false);
    try {
      await fetchSlots(lastSearch.current ?? filters);
    } catch (error) {
      setRefreshFailed(true);
      setNotice(error instanceof ApiError ? error.message : "Search is temporarily unavailable. Try again.");
    } finally {
      activeRequest.current = false;
      setBusy(null);
    }
  }

  const doctors = new Map(slots?.map((slot) => [`${slot.doctorName} | ${slot.clinicName}`, slot]));
  const clinics = new Map(slots?.map((slot) => [`${slot.clinicName} | ${slot.area}`, slot]));

  if (compact && !homeExpanded) {
    return (
      <section className="home-booking-bar" aria-label="Find or book care">
        <div className="home-header-actions">
          {!profileLoading && <Link className="home-account-link" href="/patient/profile">{patientProfile ? "My profile" : "Sign in"}</Link>}
        <button ref={receiptTrigger} type="button" className="home-appointments-button" aria-expanded={receiptOpen || appointmentsListOpen} onClick={openAppointments}>
          <span aria-hidden="true">▣</span> Appointments
          {upcomingAppointments.length > 0 && <span className="appointment-count">{upcomingAppointments.length}</span>}
        </button>
        </div>
        {(receiptOpen || appointmentsListOpen) && (
          <aside className="appointment-drawer" aria-label="Appointment details">
            <div className="appointment-drawer-header">
              <h2>Appointment details</h2>
              <button type="button" aria-label="Close appointment details" onClick={() => { setReceiptOpen(false); setAppointmentsListOpen(false); requestAnimationFrame(() => receiptTrigger.current?.focus()); }}>×</button>
            </div>
            {receiptOpen && receiptBooking ? (
              <div className="appointment-drawer-content">
                <span className="appointment-status">{receiptBooking.status === "confirmed" ? "Confirmed" : receiptBooking.status}</span>
                <h3>{receiptBooking.doctorName}</h3>
                <p>{formatSlotLocation(receiptBooking)}</p>
                <p>{formatSlotTime(receiptBooking.startsAt)}</p>
                <p>Patient · {receiptBooking.attendeeName || (mysqlMode ? patientProfile?.name : "Demo patient") || "Patient"}</p>
                <p>Consultation fee · {formatConsultationFee(receiptBooking.consultationFeePKR)}</p>
                <p>Reference · {receiptBooking.reference}</p>
                {receiptBooking.consultationMode !== "ONLINE" && <a className="drawer-directions" href={`https://maps.google.com/?q=${encodeURIComponent([receiptBooking.clinicName, receiptBooking.area].filter(Boolean).join(", "))}`} target="_blank" rel="noreferrer">Get directions</a>}
              </div>
            ) : upcomingAppointments.length ? (
              <div className="appointment-drawer-content">
                <p>Select an appointment to view its details.</p>
                {upcomingAppointments.map((appointment) => <button className="appointment-list-item" key={appointment.reference} type="button" onClick={() => { setReceiptBooking(appointment); setAppointmentsListOpen(false); setReceiptOpen(true); }}><strong>{appointment.doctorName}</strong><span>{appointment.clinicName} · {formatSlotTime(appointment.startsAt)}</span></button>)}
              </div>
            ) : <p className="appointment-drawer-empty">No upcoming appointments.</p>}
          </aside>
        )}
        {homeConfirmation && <p className="home-confirmation" role="status">{homeConfirmation}</p>}
        {mysqlMode ? (
          <button
            className="primary"
            type="button"
            disabled={busy !== null}
            onClick={() => { setHomeExpanded(true); void searchManually(mysqlInitialFilters); }}
          >
            Browse open appointments
          </button>
        ) : (
          <form className="home-intake-form" onSubmit={(event) => { event.preventDefault(); setHomeExpanded(true); void runIntake(); }}>
            <label className="sr-only" htmlFor="home-intake-prompt">Tell us what you want to find or book</label>
            <input id="home-intake-prompt" value={intakeMessage} disabled={busy !== null} onChange={(event) => setIntakeMessage(event.target.value)} placeholder="Tell us what you want to find or book." />
            <button type="submit" aria-label="Find care" disabled={busy !== null || !intakeMessage.trim()}>↑</button>
          </form>
        )}
      </section>
    );
  }

  if (compact && !mysqlMode) {
    const matchedDoctors = Array.from(new Map((slots ?? []).map((slot) => [`${slot.doctorName}|${slot.clinicName}`, slot])).values());
    const visibleSlots = (slots ?? []).filter((slot) => !chatDoctor || slot.doctorName === chatDoctor);
    const resetChat = () => {
      setSentMessage("");
      setHomeExpanded(false);
      setChatDoctor(null);
      setSelectedSlot(null);
      setReviewing(false);
      setIntakeResult(null);
      setNotice("");
      setSlots(null);
      setIntakeMessage("");
    };
    const sendChat = () => {
      setChatDoctor(null);
      setSelectedSlot(null);
      setReviewing(false);
      void runIntake();
    };
    return (
      <section className="patient-chat" aria-label="Care search">
        <button className="chat-close" type="button" onClick={resetChat}>Close</button>
        <div className="chat-content" aria-live="polite">
          {sentMessage && <p className="chat-message">{sentMessage}</p>}
          {busy === "intake" && <p className="chat-heading">Finding suitable fictional care options…</p>}
          {intakeResult?.status === "clarify" && <>
            <h2 className="chat-heading">{intakeResult.message}</h2>
            <div className="chat-choices">{intakeResult.missingField === "area" && demoAreas.map(({ id, label }) => <button key={id} type="button" onClick={() => void runIntake(undefined, id)}>{label}</button>)}</div>
          </>}
          {intakeResult?.status === "handoff" && <div className="chat-notice"><h2>Care-team handoff</h2><p>{intakeResult.message}</p></div>}
          {notice && !selectedSlot && !((intakeResult?.status === "clarify" || intakeResult?.status === "handoff") && notice === intakeResult.message) && <p className="chat-notice" role="status">{notice}</p>}
          {!selectedSlot && !chatDoctor && matchedDoctors.length > 0 && <>
            <h2 className="chat-heading">Here are available options. Choose a doctor to see times.</h2>
            <p className="chat-subheading">Fictional demo results · Pakistan time</p>
            <div className="chat-list">{matchedDoctors.map((doctor) => <button key={doctor.slotId} type="button" className="chat-list-item" onClick={() => setChatDoctor(doctor.doctorName)}><strong>{doctor.doctorName}</strong><span>{doctor.specialty ?? "No specialty listed"} · {doctor.clinicName}</span><span>{formatConsultationFee(doctor.consultationFeePKR)} · {doctor.area ?? "Location not recorded"}{(() => { const distance = findDemoPractice(doctor.doctorName, doctor.clinicName)?.demoDistanceKm; return distance == null ? null : ` · ${distance.toFixed(1)} km from area center (demo)`; })()}</span></button>)}</div>
          </>}
          {!selectedSlot && chatDoctor && <>
            <p className="chat-message chat-message-inline">{chatDoctor}</p>
            <h2 className="chat-heading">Which time works for you?</h2>
            <p className="chat-subheading">Availability is checked again when you confirm.</p>
            <div className="chat-choices">{visibleSlots.map((slot) => <button key={slot.slotId} type="button" onClick={() => selectSlot(slot)}>{formatSlotTime(slot.startsAt).replace(/^.*?, /, "")}</button>)}</div>
          </>}
          {selectedSlot && !reviewing && <>
            <p className="chat-message chat-message-inline">{formatSlotTime(selectedSlot.startsAt)}</p>
            <h2 className="chat-heading">Who is this appointment for?</h2>
            <div className="chat-choices"><button type="button" disabled={profileLoading} aria-pressed={attendeeChosen && attendeeType === "myself"} onClick={() => chooseAttendee("myself")}>Myself</button><button type="button" disabled={profileLoading} aria-pressed={attendeeChosen && attendeeType === "someone_else"} onClick={() => chooseAttendee("someone_else")}>Someone else</button></div>
            {attendeeChosen && <form className="chat-contact-form" onSubmit={confirmGuest}>
              {attendeeType === "someone_else" && <label>Patient’s full name<input required value={attendeeName} onChange={(event) => setAttendeeName(event.target.value)} /></label>}
              {!patientProfile && <label>{attendeeType === "someone_else" ? "Booker’s full name" : "Your full name"}<input required value={guest.name} onChange={(event) => setGuest((value) => ({ ...value, name: event.target.value }))} /></label>}
              <label>{patientProfile && attendeeType === "myself" ? "Phone number" : "Phone number or email"}<input required type={patientProfile && attendeeType === "myself" ? "tel" : "text"} value={guest.contact} onChange={(event) => setGuest((value) => ({ ...value, contact: event.target.value }))} /></label>
              <button className="chat-primary" type="submit">Continue</button>
            </form>}
          </>}
          {selectedSlot && reviewing && <section className="chat-review" aria-labelledby="review-title"><h2 id="review-title">Review appointment</h2><p><strong>{selectedSlot.doctorName}</strong><br />{formatSlotLocation(selectedSlot)}<br />{formatSlotTime(selectedSlot.startsAt)}<br />Consultation fee · {formatConsultationFee(selectedSlot.consultationFeePKR)}</p><hr /><p>Patient · {attendeeType === "myself" ? guest.name : attendeeName}<br />Contact · {guest.contact}</p><div><button className="chat-primary" type="button" disabled={busy !== null} onClick={() => void confirmReviewedBooking()}>{busy === "book" ? "Saving…" : "Confirm booking"}</button><button type="button" onClick={() => setReviewing(false)}>Edit</button><button type="button" onClick={() => { setSelectedSlot(null); setChatDoctor(chatDoctor); setReviewing(false); }}>Change time</button></div></section>}
        </div>
        <form className="home-intake-form chat-composer" onSubmit={(event) => { event.preventDefault(); sendChat(); }}>
          <label className="sr-only" htmlFor="chat-prompt">Tell us what you want to find or book</label>
          <input id="chat-prompt" value={intakeMessage} disabled={busy !== null} onChange={(event) => setIntakeMessage(event.target.value)} placeholder="Tell us what you want to find or book." />
          <button type="submit" aria-label="Find care" disabled={busy !== null || !intakeMessage.trim()}>↑</button>
        </form>
      </section>
    );
  }

  return (
    <div className="booking-grid">
      {compact && <button className="booking-close" type="button" onClick={() => { setHomeExpanded(false); setAppointmentsListOpen(false); setReceiptOpen(false); }}>Close</button>}
      <section className="panel search-panel" aria-labelledby="search-heading">
        <h2 id="search-heading">Find an appointment</h2>
        <p className="flow-label">{mysqlMode ? "Search the fictional MySQL schedule by city, recorded specialty, doctor, date or time." : "Describe when and where you need an appointment, or search with filters."}</p>
        {mysqlMode ? (
          <div className="intake-section">
            <div className="intake-header">
              <strong>MySQL schedule search</strong>
              <span className="ai-mode-badge">
                {filters.mode === "ONLINE" ? "Online · not city-filtered" : filters.area ? `In person · ${filters.area}` : "In person · all recorded cities"}
              </span>
            </div>
              <p>Search uses actual recorded locations, modes and specialties. No neighborhood or pre-booking fee is inferred.</p>
            <form className="directory-filters" onSubmit={(event) => { event.preventDefault(); void searchManually(filters); }}>
                <label>Consultation mode
                  <select
                    value={filters.mode ?? "IN_PERSON"}
                    onChange={(event) => {
                      const mode = event.target.value;
                      setFilters((previous) => ({
                        ...previous,
                        mode,
                        area: mode === "ONLINE" ? "" : previous.area || "Lahore",
                        locationId: mode === "ONLINE" ? "" : previous.locationId,
                        locationLabel: mode === "ONLINE" ? "" : previous.locationLabel
                      }));
                    }}
                  >
                    <option value="IN_PERSON">In person</option>
                    <option value="ONLINE">Online</option>
                  </select>
                </label>
                {filters.mode !== "ONLINE" && (
                  <label>City<input maxLength={255} value={filters.area} onChange={(event) => updateFilter("area", event.target.value)} /></label>
                )}
                {filters.locationId && <p className="time-zone">Selected location · {filters.locationLabel || "From doctor profile"}</p>}
              <label>Doctor name<input maxLength={255} value={filters.doctorName} onChange={(event) => updateFilter("doctorName", event.target.value)} /></label>
              <label>Recorded specialty<input maxLength={255} value={filters.specialty} onChange={(event) => updateFilter("specialty", event.target.value)} /></label>
              <label>Date<input type="date" value={filters.date} onChange={(event) => updateFilter("date", event.target.value)} /></label>
              <label>Available after<input type="time" value={filters.after} onChange={(event) => updateFilter("after", event.target.value)} /></label>
              <button className="primary" type="submit" disabled={busy !== null}>Search open slots</button>
            </form>
          </div>
        ) : (
        <>
        {/* Natural Language AI Intake Section */}
        <div className="intake-section">
          <div className="intake-header">
            <label htmlFor="intake-prompt">
              <strong>Smart intake</strong> <span>(AI assistance)</span>
            </label>
            <span className="ai-mode-badge" title="Intake interpretations use fictional Lahore clinic rules and PKT clock">
              Simulated AI · PKT clock
            </span>
          </div>

          <div className="intake-input-row">
            <input
              id="intake-prompt"
              type="text"
              value={intakeMessage}
              disabled={busy !== null}
              onChange={(e) => setIntakeMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void runIntake();
                }
              }}
              placeholder="e.g. General physician near Johar Town today after 5 p.m."
            />
            <button
              type="button"
              className="primary intake-action"
              disabled={busy !== null || !intakeMessage.trim()}
              onClick={() => void runIntake()}
            >
              {busy === "intake" ? "Interpreting…" : "Interpret"}
            </button>
          </div>

          {busy === "intake" && (
            <p className="intake-loading-text" role="status">
              Interpreting scheduling preferences and resolving PKT clock…
            </p>
          )}

          {/* Quick intake test chips */}
          <div className="intake-chips">
            <span className="chips-label">Examples:</span>
            <button
              type="button"
              className="prompt-chip"
              disabled={busy !== null}
              onClick={() => {
                const prompt = "General physician near Johar Town today after 5 p.m.";
                setIntakeMessage(prompt);
                void runIntake(prompt);
              }}
            >
              Clear intake
            </button>
            <button
              type="button"
              className="prompt-chip"
              disabled={busy !== null}
              onClick={() => {
                const prompt = "Doctor today after 5 p.m.";
                setIntakeMessage(prompt);
                void runIntake(prompt);
              }}
            >
              Ambiguous area
            </button>
            <button
              type="button"
              className="prompt-chip"
              disabled={busy !== null}
              onClick={() => {
                const prompt = "I have severe chest pain and trouble breathing";
                setIntakeMessage(prompt);
                void runIntake(prompt);
              }}
            >
              Clinical handoff
            </button>
          </div>

          {/* Intake Response Feedbacks */}
          {intakeResult && intakeResult.status === "ready" && (
            <div className="intake-feedback ready-feedback" role="status">
              <div className="feedback-tag">Preferences identified · {intakeResult.mode} AI</div>
              <p>{intakeResult.summary}</p>
            </div>
          )}

          {intakeResult && intakeResult.status === "clarify" && (
            <div className="intake-feedback clarify-feedback" role="alert">
              <div className="feedback-tag">Clarification needed · {intakeResult.mode} AI</div>
              <p>{intakeResult.message}</p>
              {intakeResult.missingField === "area" && (
                <div className="clarify-options">
                  {demoAreas.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      className="clarify-btn"
                      disabled={busy !== null}
                      onClick={() => void runIntake(undefined, id)}
                    >
                      Select {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {intakeResult && intakeResult.status === "handoff" && (
            <div className="intake-feedback handoff-feedback" role="alert">
              <div className="feedback-tag handoff-tag">Care-Team Handoff</div>
              <p>{intakeResult.message}</p>
              <button
                type="button"
                className="handoff-booking-btn"
                disabled={busy !== null}
                onClick={() => {
                  updateFilter("specialty", "general-physician");
                  void fetchSlots({ ...filters, specialty: "general-physician" });
                }}
              >
                Schedule In-Person General Consultation
              </button>
            </div>
          )}

          {intakeResult && intakeResult.status === "manual_search" && (
            <div className="intake-feedback manual-feedback" role="status">
              <div className="feedback-tag">{intakeResult.reason === "booking_help" ? "Booking help" : "Scheduling unavailable"}</div>
              <p>{intakeResult.message}</p>
            </div>
          )}
        </div>
        </>
        )}
      </section>

      <section className="panel results-panel" aria-labelledby="results-heading">
        <div className="results-header">
          <h2 id="results-heading">Available slots</h2>
          <div className="result-actions"><span className="time-zone">{mysqlMode ? "MySQL schedule · PKT" : "Pakistan time"}</span>{upcomingAppointments.length > 0 && <button ref={receiptTrigger} type="button" className="appointments-button" aria-expanded={receiptOpen || appointmentsListOpen} onClick={openAppointments}>Appointments<span className="appointment-count">{upcomingAppointments.length}</span></button>}</div>
        </div>

        {appointmentsListOpen && upcomingAppointments.length > 1 && <section className="appointments-list" aria-label="Upcoming appointments"><h3>Choose an appointment</h3>{upcomingAppointments.map((appointment) => <button key={appointment.reference} type="button" className="appointment-list-item" onClick={() => { setReceiptBooking(appointment); setAppointmentsListOpen(false); setReceiptOpen(true); requestAnimationFrame(() => confirmationHeading.current?.focus()); }}><strong>{appointment.doctorName}</strong><span>{appointment.clinicName} · {formatSlotTime(appointment.startsAt)}</span><span>Reference {appointment.reference}</span></button>)}</section>}

        {receiptBooking && receiptOpen && <section className="confirmation receipt-panel" role="dialog" aria-labelledby="receipt-title">
          <div className="card-heading"><h3 id="receipt-title" ref={confirmationHeading} tabIndex={-1}>{mysqlMode ? "Appointment receipt" : "Demo appointment receipt"}</h3><button className="close-receipt" type="button" aria-label="Close appointment details" onClick={() => { setReceiptOpen(false); requestAnimationFrame(() => receiptTrigger.current?.focus()); }}>×</button></div>
          <p><strong>{receiptBooking.doctorName}</strong></p><p>{formatSlotLocation(receiptBooking)}</p><p>{formatSlotTime(receiptBooking.startsAt)}</p><p>Status · {receiptBooking.status === "confirmed" ? "Confirmed" : receiptBooking.status}</p><p>Patient · {receiptBooking.attendeeName || (mysqlMode ? patientProfile?.name : "Demo patient") || "Patient"}</p><p>Consultation fee · {formatConsultationFee(receiptBooking.consultationFeePKR)}</p><p className="reference">Booking reference <strong>{receiptBooking.reference}</strong></p>{receiptBooking.consultationMode !== "ONLINE" && <a className="directions-link" href={`https://maps.google.com/?q=${encodeURIComponent([receiptBooking.clinicName, receiptBooking.area].filter(Boolean).join(", "))}`} target="_blank" rel="noreferrer">Get directions</a>}
        </section>}

        {/* Unresolved booking attempt banner */}
        {unresolvedAttempt && (
          <div className="unresolved-banner" role="region" aria-labelledby="unresolved-heading">
            <h3 id="unresolved-heading" ref={unresolvedHeading} tabIndex={-1}>
              Unconfirmed booking attempt
            </h3>
            <p>
              {unresolvedAttempt.doctorName
                ? `An attempt to book ${unresolvedAttempt.doctorName} (${
                    unresolvedAttempt.startsAt ? formatSlotTime(unresolvedAttempt.startsAt) : "selected slot"
                  }) could not be verified.`
                : "A recent booking attempt could not be verified."}{" "}
              Select Retry booking to check if it was saved, or discard to choose another slot.
            </p>
            <div className="unresolved-actions">
              <button
                className="primary retry-action"
                type="button"
                disabled={busy !== null}
                onClick={() => void book(unresolvedAttempt.slotId, true)}
              >
                {busy === "book" && pendingSlotId === unresolvedAttempt.slotId ? "Checking status…" : "Retry booking"}
              </button>
              <button
                className="discard-action"
                type="button"
                disabled={busy !== null}
                onClick={discardAttempt}
              >
                Discard attempt
              </button>
            </div>
          </div>
        )}

        {notice && <p role="alert" className="notice">{notice}</p>}
        {selectedSlot && (mysqlMode ? (
          <section className="guest-form" aria-labelledby="mysql-booking-review-heading">
            <h3 id="mysql-booking-review-heading">Review appointment</h3>
            <p><strong>{selectedSlot.doctorName}</strong> · {selectedSlot.clinicName}</p>
            <p>{selectedSlot.area ?? "Location not recorded"} · {formatSlotTime(selectedSlot.startsAt)}</p>
            <p>{selectedSlot.specialty ? `Listed specialties · ${selectedSlot.specialty}` : "No specialty listed"}</p>
            <p>Consultation fee · {formatConsultationFee(selectedSlot.consultationFeePKR)}</p>
            {profileLoading ? (
              <p role="status">Checking your patient session…</p>
            ) : patientProfile ? (
              <>
                <p>Patient · {patientProfile.name}<br />Booking is limited to this signed-in patient account.</p>
                <div className="guest-actions">
                  <button className="primary" type="button" disabled={busy !== null} onClick={() => void confirmReviewedBooking()}>{busy === "book" ? "Saving…" : "Confirm booking"}</button>
                  <button className="discard-action" type="button" disabled={busy !== null} onClick={() => setSelectedSlot(null)}>Change time</button>
                </div>
              </>
            ) : (
              <>
                <p role="status">Sign in to reserve this slot and retrieve its saved receipt.</p>
                <div className="guest-actions">
                  <Link className="primary-link" href="/patient/profile">Sign in</Link>
                  <button className="discard-action" type="button" onClick={() => setSelectedSlot(null)}>Change time</button>
                </div>
              </>
            )}
          </section>
        ) : (
          <form className="guest-form" onSubmit={confirmGuest} aria-labelledby="guest-heading">
            <h3 id="guest-heading">{reviewing ? "Review appointment" : "Who is this for?"}</h3>
            <p><strong>{selectedSlot.doctorName}</strong> · {formatSlotLocation(selectedSlot)} · {formatSlotTime(selectedSlot.startsAt)}</p>
            {!reviewing ? <>
              <div className="attendee-choice" role="group" aria-label="Appointment attendee"><button type="button" aria-pressed={attendeeType === "myself"} className={attendeeType === "myself" ? "choice-active" : "choice-button"} onClick={() => setAttendeeType("myself")}>Myself</button><button type="button" aria-pressed={attendeeType === "someone_else"} className={attendeeType === "someone_else" ? "choice-active" : "choice-button"} onClick={() => setAttendeeType("someone_else")}>Someone else</button></div>
              {attendeeType === "someone_else" && <div className="field"><label htmlFor="attendee-name">Attendee’s full name</label><input id="attendee-name" value={attendeeName} required disabled={busy !== null} onChange={(event) => setAttendeeName(event.target.value)} /></div>}
            <p className="guest-note">Fictional demo only. {patientProfile ? "Your account details are prefilled." : <><Link href="/patient/profile">Sign in or create an account</Link>, or continue as a guest.</>} No OTP is required. Contact details stay private and aren’t shown in the receipt.</p>
              <div className="field"><label htmlFor="guest-name">Your name (booker)</label><input id="guest-name" value={guest.name} required disabled={busy !== null} onChange={(event) => setGuest((value) => ({ ...value, name: event.target.value }))} /></div>
              <div className="field"><label htmlFor="guest-contact">Phone number or email</label><input id="guest-contact" value={guest.contact} required disabled={busy !== null} onChange={(event) => setGuest((value) => ({ ...value, contact: event.target.value }))} /></div>
              <div className="guest-actions"><button className="primary" type="submit" disabled={busy !== null}>Continue to review</button><button className="discard-action" type="button" disabled={busy !== null} onClick={() => setSelectedSlot(null)}>Change time</button></div>
            </> : <><div className="review-summary"><p><strong>Attendee</strong> · {attendeeType === "myself" ? guest.name : attendeeName}</p><p><strong>Booking contact</strong> · {guest.name} · {guest.contact}</p><p><strong>Consultation fee</strong> · {formatConsultationFee(selectedSlot.consultationFeePKR)}</p></div><div className="guest-actions"><button className="primary" type="button" disabled={busy !== null} onClick={() => void confirmReviewedBooking()}>{busy === "book" ? "Saving…" : "Confirm booking"}</button><button className="discard-action" type="button" disabled={busy !== null} onClick={() => setReviewing(false)}>Edit details</button><button className="discard-action" type="button" disabled={busy !== null} onClick={() => { setSelectedSlot(null); setReviewing(false); }}>Change time</button></div></>}
          </form>
        ))}

        {/* When refreshing fails, offer clear way to search again */}
        {refreshFailed && (
          <div className="action-row">
            <button className="primary refresh-action" type="button" disabled={busy !== null} onClick={() => void retryLastSearch()}>
              Search again
            </button>
          </div>
        )}

        <div role="status" aria-live="polite">
          {busy === "search" && <p className="empty-state">Looking for open appointments…</p>}
          {busy === "book" && (
            <p className="booking-status">
              Checking availability and saving your {booking ? "new " : ""}booking…
            </p>
          )}
          {busy === null && slots === null && !notice && (
            <p className="empty-state">{mysqlMode ? "Choose a consultation mode and search recorded open appointments." : "Choose an area and search to see open appointments."}</p>
          )}
          {/* Clear empty state telling user to change filters when no slots remain */}
          {busy === null && (slots?.length === 0 || conflictEmpty) && (
            <p className="empty-state">
              {mysqlMode ? "No open appointments match these recorded filters. Try changing the city, mode, date, time, doctor or specialty." : "No open appointments match your search. Try changing the area, date, time or specialty."}
            </p>
          )}
        </div>

        {slots && slots.length > 0 && !conflictEmpty && (
          <>
            <details className="sample">
              <summary className="text-button">Doctor and clinic profiles</summary>
              <p>{mysqlMode ? "Fictional providers and listed specialties from the MySQL demo database." : "Fictional profiles for the available appointments below."}</p>
              <h3>Doctors</h3>
              <ul>
                {[...doctors].map(([key, doctor]) => (
                  <li key={key}><strong>{doctor.doctorName}</strong> · {doctor.specialty ?? "No specialty listed"} · {doctor.clinicName}</li>
                ))}
              </ul>
              <h3>Clinics</h3>
              <ul>
                {[...clinics].map(([key, clinic]) => (
                  <li key={key}><strong>{clinic.clinicName}</strong> · {mysqlMode ? clinic.area ?? "Location not recorded" : `${clinic.area}, Lahore`}</li>
                ))}
              </ul>
            </details>
            {slots.length > slotPageSize && (
              <p role="status">Showing {Math.min(visibleSlots, slots.length)} of {slots.length} available slots.</p>
            )}
            {slotsTruncated && <p role="status">Showing the first 100 matches. Refine the filters to narrow the results.</p>}
            <ul className="slot-list">
              {slots.slice(0, visibleSlots).map((slot) => {
                const isUnresolvedSlot = unresolvedAttempt?.slotId === slot.slotId;
                const isBlockedByOtherAttempt = unresolvedAttempt != null && !isUnresolvedSlot;
                const listedSpecialties = slot.specialty ? `Listed specialties · ${slot.specialty}` : "No specialty listed";

                return (
                  <li className={`slot ${isUnresolvedSlot ? "slot-unresolved" : ""}`} key={slot.slotId}>
                    <div>
                      <h3>{slot.doctorName}</h3>
                      <p>{listedSpecialties} · {formatSlotLocation(slot)}</p>
                      {slot.consultationMode && <p>Consultation mode · {slot.consultationMode === "ONLINE" ? "Online" : "In person"}</p>}
                      <p className="slot-time">
                        <time dateTime={slot.startsAt}>{formatSlotTime(slot.startsAt)}</time>
                      </p>
                      <p>Consultation fee · {formatConsultationFee(slot.consultationFeePKR)}</p>
                      {isUnresolvedSlot && (
                        <p className="slot-pending-label">Verification pending for this slot</p>
                      )}
                    </div>
                    <button
                      type="button"
                      className={`book-action ${isUnresolvedSlot ? "retry-slot-action" : ""}`}
                      disabled={busy !== null || (mysqlMode && profileLoading)}
                      aria-label={
                        isUnresolvedSlot
                          ? `Retry unconfirmed booking with ${slot.doctorName}`
                          : isBlockedByOtherAttempt
                          ? `Resolve pending booking before choosing ${slot.doctorName}`
                          : `Book appointment with ${slot.doctorName}, ${formatSlotTime(slot.startsAt)}`
                      }
                      onClick={() => isUnresolvedSlot ? void book(slot.slotId, true) : selectSlot(slot)}
                    >
                      {busy === "book" && pendingSlotId === slot.slotId
                        ? "Booking…"
                        : isUnresolvedSlot
                        ? "Retry this slot"
                        : "Select slot"}
                    </button>
                  </li>
                );
              })}
            </ul>
            {visibleSlots < slots.length && (
              <button className="text-button" type="button" disabled={busy !== null} onClick={() => setVisibleSlots((count) => count + slotPageSize)}>
                Show more slots
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
