"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Slot = { slotId: string; startsAt: string; clinicName: string };
export function TimePicker({ area, doctorName, specialty, times: _times }: { area: string; doctorName: string; specialty: string; times: readonly string[] }) {
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Slot[]>([]); const [selected, setSelected] = useState<Slot | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  useEffect(() => {
    let current = true; setBusy(true); setError(""); setSelected(null); setSlots([]);
    const query = new URLSearchParams({ area, date, doctorName });
    fetch(`/api/slots?${query}`, { cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error?.message || "Available times could not be loaded."); if (current) setSlots(data.slots as Slot[]); }).catch((caught) => { if (current) setError(caught instanceof Error ? caught.message : "Available times could not be loaded."); }).finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [area, date, doctorName]);
  const groups = useMemo(() => [...new Set(slots.map((slot) => slot.clinicName))], [slots]);
  function time(startsAt: string) { return new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit" }).format(new Date(startsAt)); }
  const continueHref = selected && !busy && !error ? `/patient?area=${area}&doctorName=${encodeURIComponent(doctorName)}&specialty=${specialty}&date=${date}&slotId=${encodeURIComponent(selected.slotId)}` : undefined;
  return <aside className="pick-time-card"><p className="eyebrow">Booking</p><h2>Pick a time</h2><p>{groups.join(", ") || "Practice location"} · select an open visit</p><label htmlFor="profile-date">Date</label><input id="profile-date" type="date" value={date} onChange={(event) => { setSelected(null); setSlots([]); setDate(event.target.value); }} /><div className="time-choice-list" role="group" aria-label="Available appointment times">{busy ? <p className="muted">Loading open times…</p> : slots.length ? slots.map((slot) => <button type="button" key={slot.slotId} aria-pressed={selected?.slotId === slot.slotId} className={selected?.slotId === slot.slotId ? "time-choice time-choice-selected" : "time-choice"} onClick={() => setSelected(slot)}>{time(slot.startsAt)}</button>) : <p className="muted">{error || `No open times for this date. Choose another date.`}</p>}</div>{error && <p className="error-message" role="alert">{error}</p>}{continueHref ? <Link className="primary-link continue-link" href={continueHref}>Continue</Link> : <button className="primary" disabled>Choose a time to continue</button>}</aside>;
}
