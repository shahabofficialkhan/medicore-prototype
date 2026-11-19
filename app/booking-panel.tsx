"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

type Slot = {
  slotId: string;
  doctorName: string;
  specialty: string;
  clinicName: string;
  area: string;
  startsAt: string;
};

type Booking = Slot & { status: "confirmed"; reference: string };

type Filters = {
  area: string;
  date: string;
  after: string;
  specialty: string;
  doctorName: string;
};

type BookingAttempt = {
  slotId: string;
  patientId: string;
  requestId: string;
  doctorName?: string;
  startsAt?: string;
  clinicName?: string;
  specialty?: string;
};

class ApiError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

const initialFilters: Filters = { area: "johar-town", date: "", after: "", specialty: "", doctorName: "" };
const sampleFilters: Filters = { ...initialFilters, after: "17:00", specialty: "general-physician" };
const confirmationKey = "medicore-demo-confirmation";
const attemptKey = "medicore-demo-booking-attempt";
const searchKey = "medicore-demo-last-search";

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
  throw new ApiError(body?.error?.message || "MediCore could not complete this request.", body?.error?.code);
}

export function BookingPanel() {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState<"search" | "book" | null>(null);
  const [pendingSlotId, setPendingSlotId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [unresolvedAttempt, setUnresolvedAttempt] = useState<BookingAttempt | null>(null);
  const [conflictEmpty, setConflictEmpty] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [sampleApplied, setSampleApplied] = useState(false);

  const activeRequest = useRef(false);
  const lastSearch = useRef<Filters | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const unresolvedHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const savedBooking = readSession<Booking>(confirmationKey);
    if (savedBooking) setBooking(savedBooking);

    const savedSearch = readSession<Filters>(searchKey);
    if (savedSearch) {
      lastSearch.current = savedSearch;
      setFilters(savedSearch);
    }

    const savedAttempt = readSession<BookingAttempt>(attemptKey);
    if (savedAttempt) {
      setUnresolvedAttempt(savedAttempt);
      setNotice("You have an unconfirmed booking attempt. Select Retry booking to verify its status.");
    }
  }, []);

  function updateFilter(name: keyof Filters, value: string) {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setSampleApplied(false);
  }

  async function fetchSlots(searchFilters: Filters): Promise<Slot[]> {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(searchFilters)) {
      if (value.trim()) query.set(name, value.trim());
    }
    const response = await fetch(`/api/slots?${query}`, { cache: "no-store" });
    const data = await readResponse<{ slots: Slot[] }>(response);
    setSlots(data.slots);
    lastSearch.current = searchFilters;
    writeSession(searchKey, searchFilters);
    return data.slots;
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current) return;
    activeRequest.current = true;
    setBusy("search");
    setSlots(null);
    setNotice("");
    setConflictEmpty(false);
    setRefreshFailed(false);
    try {
      await fetchSlots(filters);
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : "Search is temporarily unavailable. Try again.");
    } finally {
      activeRequest.current = false;
      setBusy(null);
    }
  }

  async function book(slotId: string, isRetry = false) {
    if (activeRequest.current) return;

    // Requirement 2: Protect unresolved attempt from being silently replaced by a different slot selection.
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

    let attempt = unresolvedAttempt && (unresolvedAttempt.slotId === slotId || isRetry)
      ? unresolvedAttempt
      : null;

    if (!attempt) {
      const selectedSlot = slots?.find((s) => s.slotId === slotId);
      attempt = {
        slotId,
        patientId: "demo-patient-browser",
        requestId: crypto.randomUUID(),
        doctorName: selectedSlot?.doctorName,
        startsAt: selectedSlot?.startsAt,
        clinicName: selectedSlot?.clinicName,
        specialty: selectedSlot?.specialty
      };
      // Keep attempt in session storage so mid-flight drop is saved
      writeSession(attemptKey, attempt);
    }

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotId: attempt.slotId,
          requestId: attempt.requestId,
          patientId: attempt.patientId
        })
      });

      const saved = await readResponse<Booking>(response);
      if (saved.status !== "confirmed" || !saved.reference) {
        throw new Error("Unexpected booking response");
      }

      setBooking(saved);
      writeSession(confirmationKey, saved);
      setUnresolvedAttempt(null);
      writeSession(attemptKey, null);
      setSlots((current) => current?.filter((s) => s.slotId !== slotId) ?? null);
      requestAnimationFrame(() => confirmationHeading.current?.focus());
    } catch (error) {
      if (error instanceof ApiError && error.code === "SLOT_UNAVAILABLE") {
        // Requirement 3: On SLOT_UNAVAILABLE, clear resolved attempt and refresh last search.
        setUnresolvedAttempt(null);
        writeSession(attemptKey, null);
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
        setUnresolvedAttempt(null);
        writeSession(attemptKey, null);
        setNotice("This booking request expired. Choose an appointment again to continue.");
      } else {
        // Requirement 2: Uncertain error or lost response. Keep attempt saved across retries and same-tab refresh.
        setUnresolvedAttempt(attempt);
        writeSession(attemptKey, attempt);
        setNotice("MediCore could not verify whether your booking was saved. Retry to check its status.");
        requestAnimationFrame(() => unresolvedHeading.current?.focus());
      }
    } finally {
      activeRequest.current = false;
      setBusy(null);
      setPendingSlotId(null);
    }
  }

  function discardAttempt() {
    setUnresolvedAttempt(null);
    writeSession(attemptKey, null);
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

  return (
    <div className="booking-grid">
      <section className="panel search-panel" aria-labelledby="search-heading">
        <h2 id="search-heading">Find an appointment</h2>
        <form onSubmit={search}>
          <fieldset disabled={busy !== null}>
            <div className="field">
              <label htmlFor="area">Area</label>
              <select id="area" name="area" value={filters.area} onChange={(event) => updateFilter("area", event.target.value)} required>
                <option value="johar-town">Johar Town</option>
                <option value="gulberg">Gulberg</option>
              </select>
            </div>
            <div className="field-pair">
              <div className="field">
                <label htmlFor="date">Date <span>(optional)</span></label>
                <input id="date" name="date" type="date" value={filters.date} onChange={(event) => updateFilter("date", event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="after">After <span>(PKT)</span></label>
                <input id="after" name="after" type="time" value={filters.after} onChange={(event) => updateFilter("after", event.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="specialty">Specialty <span>(optional)</span></label>
              <select id="specialty" name="specialty" value={filters.specialty} onChange={(event) => updateFilter("specialty", event.target.value)}>
                <option value="">Any specialty</option>
                <option value="general-physician">General physician</option>
                <option value="dermatologist">Dermatologist</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="doctor">Doctor name <span>(optional)</span></label>
              <input id="doctor" name="doctorName" type="text" value={filters.doctorName} onChange={(event) => updateFilter("doctorName", event.target.value)} />
            </div>
            <button className="primary search-action" type="submit">
              {busy === "search" ? "Searching…" : "Search available slots"}
            </button>
          </fieldset>
        </form>
        <div className="sample">
          <button
            className="text-button"
            type="button"
            disabled={busy !== null}
            onClick={() => {
              setFilters(sampleFilters);
              setSampleApplied(true);
            }}
          >
            Try a sample request
          </button>
          <p>Simulated intake · “General physician in Johar Town after 5 pm.”</p>
          {sampleApplied && <p role="status">Sample filters applied. Select Search available slots.</p>}
        </div>
      </section>

      <section className="panel results-panel" aria-labelledby="results-heading">
        <div className="results-header">
          <h2 id="results-heading">Available slots</h2>
          <span className="time-zone">Pakistan time</span>
        </div>

        {/* Requirement 4: Previous confirmation is clearly identifiable while a new request is pending */}
        {booking && (
          <div className={`confirmation ${busy === "book" ? "previous-confirmation" : ""}`}>
            {busy === "book" && (
              <span className="previous-badge" aria-label="Previous booking status">
                Previous confirmed booking
              </span>
            )}
            <h3 ref={confirmationHeading} tabIndex={-1}>
              {busy === "book" ? "Previous booking confirmed" : "Demo booking confirmed"}
            </h3>
            <p>{booking.doctorName} · {booking.clinicName}</p>
            <p>{formatSlotTime(booking.startsAt)}</p>
            <p className="reference">Booking reference <strong>{booking.reference}</strong></p>
          </div>
        )}

        {/* Requirement 2: Unresolved booking attempt banner */}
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

        {/* Requirement 3: When refreshing fails, offer clear way to search again */}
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
            <p className="empty-state">Choose an area and search to see open appointments.</p>
          )}
          {/* Requirement 3: Clear empty state telling user to change filters when no slots remain */}
          {busy === null && (slots?.length === 0 || conflictEmpty) && (
            <p className="empty-state">
              No open appointments match your search. Try changing the area, date, time or specialty.
            </p>
          )}
        </div>

        {slots && slots.length > 0 && !conflictEmpty && (
          <ul className="slot-list">
            {slots.map((slot) => {
              const isUnresolvedSlot = unresolvedAttempt?.slotId === slot.slotId;
              const isBlockedByOtherAttempt = unresolvedAttempt != null && !isUnresolvedSlot;

              return (
                <li className={`slot ${isUnresolvedSlot ? "slot-unresolved" : ""}`} key={slot.slotId}>
                  <div>
                    <h3>{slot.doctorName}</h3>
                    <p>{slot.specialty} · {slot.clinicName} · {slot.area}</p>
                    <p className="slot-time">
                      <time dateTime={slot.startsAt}>{formatSlotTime(slot.startsAt)}</time>
                    </p>
                    {isUnresolvedSlot && (
                      <p className="slot-pending-label">Verification pending for this slot</p>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`book-action ${isUnresolvedSlot ? "retry-slot-action" : ""}`}
                    disabled={busy !== null}
                    aria-label={
                      isUnresolvedSlot
                        ? `Retry unconfirmed booking with ${slot.doctorName}`
                        : isBlockedByOtherAttempt
                        ? `Resolve pending booking before choosing ${slot.doctorName}`
                        : `Book appointment with ${slot.doctorName}, ${formatSlotTime(slot.startsAt)}`
                    }
                    onClick={() => {
                      void book(slot.slotId, isUnresolvedSlot);
                    }}
                  >
                    {busy === "book" && pendingSlotId === slot.slotId
                      ? "Booking…"
                      : isUnresolvedSlot
                      ? "Retry this slot"
                      : "Book slot"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
