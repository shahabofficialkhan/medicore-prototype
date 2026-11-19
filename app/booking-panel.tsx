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
type Filters = { area: string; date: string; after: string; specialty: string; doctorName: string };
type BookingAttempt = { slotId: string; patientId: string; requestId: string };

class ApiError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

const initialFilters: Filters = { area: "johar-town", date: "", after: "", specialty: "", doctorName: "" };
const sampleFilters: Filters = { ...initialFilters, after: "17:00", specialty: "general-physician" };
const confirmationKey = "medicore-demo-confirmation";
const attemptKey = "medicore-demo-booking-attempt";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi", weekday: "short", day: "numeric", month: "short"
});
const timeFormatter = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit", hour12: true
});

function formatSlotTime(startsAt: string) {
  const date = new Date(startsAt);
  return `${dateFormatter.format(date)}, ${timeFormatter.format(date)} PKT`;
}

function readSession<T>(key: string): T | null {
  try {
    const value = sessionStorage.getItem(key);
    return value ? JSON.parse(value) as T : null;
  } catch {
    return null;
  }
}

function writeSession(key: string, value: unknown) {
  try {
    if (value == null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current page can keep working when session storage is unavailable.
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  if (response.ok) return response.json() as Promise<T>;
  const body = await response.json().catch(() => null);
  throw new ApiError(body?.error?.message || "MediCore could not complete this request.", body?.error?.code);
}

export function BookingPanel() {
  const [filters, setFilters] = useState(initialFilters);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState<"search" | "book" | null>(null);
  const [notice, setNotice] = useState("");
  const [retrySlotId, setRetrySlotId] = useState<string | null>(null);
  const [sampleApplied, setSampleApplied] = useState(false);
  const activeRequest = useRef(false);
  const lastSearch = useRef<Filters | null>(null);
  const lastAttempt = useRef<BookingAttempt | null>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setBooking(readSession<Booking>(confirmationKey));
    lastAttempt.current = readSession<BookingAttempt>(attemptKey);
    setRetrySlotId(lastAttempt.current?.slotId ?? null);
  }, []);

  function updateFilter(name: keyof Filters, value: string) {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setSampleApplied(false);
  }

  async function fetchSlots(search: Filters) {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(search)) {
      if (value.trim()) query.set(name, value.trim());
    }
    const response = await fetch(`/api/slots?${query}`, { cache: "no-store" });
    const data = await readResponse<{ slots: Slot[] }>(response);
    setSlots(data.slots);
    lastSearch.current = search;
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current) return;
    activeRequest.current = true;
    setBusy("search");
    setSlots(null);
    setNotice("");
    try {
      await fetchSlots(filters);
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : "Search is temporarily unavailable. Try again.");
    } finally {
      activeRequest.current = false;
      setBusy(null);
    }
  }

  async function book(slotId: string) {
    if (activeRequest.current) return;
    activeRequest.current = true;
    setBusy("book");
    setNotice("");
    setRetrySlotId(null);

    try {
      let attempt = lastAttempt.current;
      if (attempt?.slotId !== slotId) {
        attempt = { slotId, requestId: crypto.randomUUID(), patientId: "demo-patient-browser" };
        lastAttempt.current = attempt;
        writeSession(attemptKey, attempt);
      }

      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attempt)
      });
      const saved = await readResponse<Booking>(response);
      if (saved.status !== "confirmed" || !saved.reference) {
        throw new Error("Unexpected booking response");
      }
      setBooking(saved);
      writeSession(confirmationKey, saved);
      writeSession(attemptKey, null);
      lastAttempt.current = null;
      setSlots((current) => current?.filter((slot) => slot.slotId !== slotId) ?? null);
      requestAnimationFrame(() => confirmation.current?.focus());
    } catch (error) {
      if (error instanceof ApiError && error.code === "SLOT_UNAVAILABLE") {
        writeSession(attemptKey, null);
        lastAttempt.current = null;
        setSlots((current) => current?.filter((slot) => slot.slotId !== slotId) ?? null);
        setNotice("That appointment was taken. Choose another available time.");
        if (lastSearch.current) {
          try {
            await fetchSlots(lastSearch.current);
          } catch {
            setNotice("That appointment was taken. Search again to refresh available times.");
          }
        }
      } else if (error instanceof ApiError && error.code === "REQUEST_ID_CONFLICT") {
        writeSession(attemptKey, null);
        lastAttempt.current = null;
        setNotice("This booking request expired. Choose the appointment again to continue.");
      } else {
        setRetrySlotId(lastAttempt.current?.slotId ?? null);
        setNotice("MediCore could not verify the booking. Retry to check its status.");
      }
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
            <button className="primary search-action" type="submit">{busy === "search" ? "Searching…" : "Search available slots"}</button>
          </fieldset>
        </form>
        <div className="sample">
          <button className="text-button" type="button" disabled={busy !== null} onClick={() => { setFilters(sampleFilters); setSampleApplied(true); }}>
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
        {booking && (
          <div className="confirmation">
            <h3 ref={confirmation} tabIndex={-1}>Demo booking confirmed</h3>
            <p>{booking.doctorName} · {booking.clinicName}</p>
            <p>{formatSlotTime(booking.startsAt)}</p>
            <p className="reference">Booking reference <strong>{booking.reference}</strong></p>
          </div>
        )}
        {notice && <p role="alert" className="notice">{notice}</p>}
        {retrySlotId && (
          <button className="book-action retry-action" type="button" disabled={busy !== null} onClick={() => { void book(retrySlotId); }}>
            Retry last booking
          </button>
        )}
        <div role="status" aria-live="polite">
          {busy === "search" ? <p className="empty-state">Looking for open appointments…</p> : null}
          {busy === "book" ? <p className="booking-status">Checking availability and saving your booking…</p> : null}
          {busy === null && slots === null && !notice && <p className="empty-state">Choose an area and search to see open appointments.</p>}
          {busy === null && slots?.length === 0 && !notice && <p className="empty-state">No open appointments match your search. Try changing the date, time or specialty.</p>}
        </div>
        {slots && slots.length > 0 && (
          <ul className="slot-list">
            {slots.map((slot) => (
              <li className="slot" key={slot.slotId}>
                <div>
                  <h3>{slot.doctorName}</h3>
                  <p>{slot.specialty} · {slot.clinicName} · {slot.area}</p>
                  <p className="slot-time"><time dateTime={slot.startsAt}>{formatSlotTime(slot.startsAt)}</time></p>
                </div>
                <button
                  type="button"
                  className="book-action"
                  disabled={busy !== null}
                  aria-label={`Book appointment with ${slot.doctorName}, ${formatSlotTime(slot.startsAt)}`}
                  onClick={() => { void book(slot.slotId); }}
                >
                  Book slot
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
