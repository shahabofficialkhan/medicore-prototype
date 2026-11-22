"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Role = "doctor" | "hospital_admin" | "reception" | "finance";
type Visit = { slotId: string; doctorName: string; specialty: string; clinicName: string; area: string; startsAt: string; reference: string; attendeeName: string; consultationFeePKR: number; status: string; source: string; activity: string };
type Affiliation = { doctorName: string; status: string };
type Staff = { name: string; role: string; shift: string; status: string };
type LedgerRow = { description: string; amountPKR: number; status: string; createdAt: string };
type WalkIn = { id: string; patientLabel: string; department: string; doctorName: string; status: string; createdAt: string };
type Data = { visits?: Visit[]; upcoming?: Visit[]; completed?: Visit[]; affiliations?: Affiliation[]; staff?: Staff[]; ledger?: LedgerRow[]; byDoctor?: Array<{ doctorName: string; specialty: string; completedVisits: number }>; completedVisits?: number; bookedVisits?: number; pendingApprovals?: number; campus?: string; open?: Array<{ slotId: string; startsAt: string; clinicName: string }>; walkIns?: WalkIn[] };
type Actor = { role: Role; actorId: string };
const roles: { id: Role; label: string }[] = [{ id: "doctor", label: "Independent Doctor" }, { id: "hospital_admin", label: "Hospital administrator" }, { id: "reception", label: "Reception" }, { id: "finance", label: "Finance" }];
const doctorSections = ["today", "calendar", "appointments", "availability", "transactions"];
const hospitalSections = ["today", "doctors", "opd", "staff", "finance", "reports", "assistant"];
const labels: Record<string, string> = { today: "Today", calendar: "Calendar", appointments: "Appointments", availability: "Availability", transactions: "Transactions", doctors: "Doctors", opd: "Outpatient desk", staff: "Staff", finance: "Finance", reports: "Reports", assistant: "Assistant" };
const dateText = (value: string) => new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value));
const localDateOffset = (offset: number) => { const date = new Date(); date.setDate(date.getDate() + offset); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; };

export function Workspace({ kind }: { kind: "doctor" | "hospital" }) {
  const [actor, setActor] = useState<Actor | null>(null);
  const [section, setSection] = useState("today");
  const [data, setData] = useState<Data>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [roleChoice, setRoleChoice] = useState<Role>(kind === "doctor" ? "doctor" : "hospital_admin");
  const [availability, setAvailability] = useState({ date: "", start: "16:00", end: "18:00", duration: 30 });
  const [assistantText, setAssistantText] = useState("");
  const [financeTab, setFinanceTab] = useState("patient_billing");
  const [queueFilter, setQueueFilter] = useState({ doctor: "", status: "all", date: "" });
  const [walkin, setWalkin] = useState({ patientLabel: "", department: "General Medicine", doctorName: "Dr. Saad Example" });

  const load = useCallback(async (nextSection = section) => {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/workspace?section=${encodeURIComponent(nextSection)}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "Workspace unavailable.");
      setActor(result.actor); setData(result.data); setNotice("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Workspace unavailable."); }
    finally { setBusy(false); }
  }, [section]);
  useEffect(() => { void load(section); }, []); // initial session lookup

  async function login(role: Role) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "demo_login", role }) });
      if (!response.ok) throw new Error("Could not open this demo workspace.");
      setRoleChoice(role); setSection("today");
      const read = await fetch("/api/workspace?section=today", { cache: "no-store" }); const result = await read.json();
      if (!read.ok) throw new Error(result.error?.message || "Workspace unavailable.");
      setActor(result.actor); setData(result.data);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Workspace unavailable."); }
    finally { setBusy(false); }
  }
  async function mutate(body: Record<string, unknown>) {
    setBusy(true); setNotice(""); setError("");
    try {
      const response = await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error?.message || "Action could not be saved.");
      setNotice("Saved to the shared fictional SWCare database."); await load(section);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Action could not be saved."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    setActor(null); setData({}); setNotice("Demo workspace signed out.");
  }
  const availableSections = kind === "doctor" ? doctorSections : actor?.role === "reception" ? ["today", "opd"] : actor?.role === "finance" ? ["today", "finance", "reports"] : hospitalSections;
  const visits = data.visits ?? [];
  const filteredVisits = useMemo(() => visits.filter((visit) => (!queueFilter.doctor || visit.doctorName.toLowerCase().includes(queueFilter.doctor.toLowerCase())) && (queueFilter.status === "all" || visit.status === queueFilter.status) && (!queueFilter.date || visit.startsAt.startsWith(queueFilter.date))), [visits, queueFilter]);
  function chooseSection(value: string) { setSection(value); void load(value); }
  function parseAssistant(event: FormEvent) {
    event.preventDefault();
    const range = assistantText.match(/from\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s+to\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    const duration = assistantText.match(/(15|20|30|45|60)[ -]?minute/i);
    if (!range || !/tomorrow/i.test(assistantText) || !/example clinic/i.test(assistantText)) { setError("Try: Add 30-minute slots tomorrow from 4 to 6 PM at Example Clinic."); return; }
    const to24 = (hour: string, minute: string | undefined, suffix: string | undefined) => { let h = Number(hour); if (suffix?.toLowerCase() === "pm" && h < 12) h += 12; if (suffix?.toLowerCase() === "am" && h === 12) h = 0; return `${String(h).padStart(2,"0")}:${minute ?? "00"}`; };
    setAvailability({ date: localDateOffset(1), start: to24(range[1], range[2], range[3]), end: to24(range[4], range[5], range[6]), duration: Number(duration?.[1] ?? 30) });
    setNotice("Preview ready for Example Clinic. Review date, times, and duration before publishing."); setError("");
  }
  const roleLabel = roles.find((item) => item.id === actor?.role)?.label ?? "Demo workspace";

  return <main className="workspace-shell"><header className="workspace-topbar">
    <div className="workspace-brand-actions">
      <Link className="brand" href="/"><span className="brand-mark">+</span> SWCare</Link>
      <Link className="header-back" href="/doctor-entry">← Back</Link>
    </div>
    <span className="campus-chip">{kind === "doctor" ? "Independent practice" : "Demo Community Hospital · Main campus"}</span>
    <div className="workspace-top-actions"><Link href="/patient">Patient view</Link>{actor && <><span>{roleLabel} · Demo</span><button className="quiet-button" type="button" onClick={() => void signOut()}>Sign out</button></>}</div>
  </header>
    {!actor ? <section className="workspace-login"><p className="eyebrow">Simulated access</p><h1>{kind === "doctor" ? "Independent Doctor" : "Hospital workspace"}</h1><p>Choose a fictional role to explore the authorized workspace. This local role selector is demo access, not real identity verification.</p>{kind === "doctor" ? <button className="primary" disabled={busy} onClick={() => void login("doctor")}>Open doctor demo</button> : <><label htmlFor="demo-role">Workspace role</label><select id="demo-role" value={roleChoice} onChange={(event) => setRoleChoice(event.target.value as Role)}>{roles.filter((item) => item.id !== "doctor").map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select><button className="primary" disabled={busy} onClick={() => void login(roleChoice)}>Open {roles.find((item) => item.id === roleChoice)?.label} demo</button></>}</section> : <div className="workspace-layout"><aside className="workspace-sidebar"><p className="eyebrow">{kind === "doctor" ? "Practice" : "Campus"}</p><h2>{kind === "doctor" ? "Dr. Amina Example" : "Main campus"}</h2><nav aria-label="Workspace sections">{availableSections.map((name) => <button key={name} type="button" className={section === name ? "workspace-nav-active" : "workspace-nav"} onClick={() => chooseSection(name)}>{labels[name]}</button>)}</nav><p className="workspace-demo-note">Fictional operational data</p></aside><section className="workspace-content"><div className="workspace-heading"><div><p className="eyebrow">{kind === "doctor" ? "Independent doctor" : "Hospital workspace"}</p><h1>{labels[section]}</h1></div>{kind === "hospital" && <label className="campus-select">Campus<select defaultValue="main-campus"><option value="main-campus">Main campus · Lahore</option></select></label>}</div>{error && <p className="error-message" role="alert">{error}</p>}{notice && <p className="success-message" role="status">{notice}</p>}{busy && <p className="muted">Updating shared demo data…</p>}

      {(section === "today") && <><div className="metric-grid"><article><strong>{data.upcoming?.length ?? 0}</strong><span>Upcoming visits</span></article><article><strong>{data.completed?.length ?? data.completedVisits ?? 0}</strong><span>Completed visits</span></article><article><strong>{data.pendingApprovals ?? 0}</strong><span>Needs attention</span></article></div><section className="workspace-card"><div className="card-heading"><h2>Today and next up</h2><button className="secondary-button" onClick={() => chooseSection(kind === "doctor" ? "appointments" : "opd")}>Open {kind === "doctor" ? "appointments" : "OPD desk"}</button></div><VisitList visits={(data.upcoming ?? []).slice(0, 8)} actor={actor} onAction={(slotId, action) => void mutate({ slotId, action })}/></section>{kind === "hospital" && <section className="workspace-card"><h2>Outpatient by department</h2><p>Current campus scope · {data.bookedVisits ?? 0} booked · {data.completedVisits ?? 0} completed</p></section>}</>}

      {(section === "appointments" || section === "calendar" || section === "opd") && <section className="workspace-card"><div className="card-heading"><h2>{section === "opd" ? "Campus outpatient queue" : "Appointments from the shared booking database"}</h2>{section === "opd" && <button className="secondary-button" onClick={() => document.getElementById("walkin-name")?.focus()}>Add walk-in</button>}</div><div className="filter-row"><label>Doctor<input value={queueFilter.doctor} onChange={(event) => setQueueFilter((f) => ({ ...f, doctor: event.target.value }))} placeholder="Filter doctor" /></label><label>Status<select value={queueFilter.status} onChange={(event) => setQueueFilter((f) => ({ ...f, status: event.target.value }))}><option value="all">All statuses</option>{["confirmed","checked_in","completed","cancelled","no_show"].map((s) => <option key={s} value={s}>{s.replace("_"," ")}</option>)}</select></label><label>Date<input type="date" value={queueFilter.date} onChange={(event) => setQueueFilter((f) => ({ ...f, date: event.target.value }))} /></label></div><VisitList visits={filteredVisits} actor={actor} onAction={(slotId, action) => void mutate({ slotId, action })}/>{section === "opd" && <><h3>Walk-ins</h3><form className="inline-form" onSubmit={(event) => { event.preventDefault(); void mutate({ action: "add_walkin", ...walkin }); }}><label>Patient label<input id="walkin-name" required value={walkin.patientLabel} onChange={(e) => setWalkin({ ...walkin, patientLabel: e.target.value })} placeholder="Fictional walk-in" /></label><label>Department<input required value={walkin.department} onChange={(e) => setWalkin({ ...walkin, department: e.target.value })} /></label><label>Doctor<input required value={walkin.doctorName} onChange={(e) => setWalkin({ ...walkin, doctorName: e.target.value })} /></label><button className="primary">Add walk-in</button></form><WalkInList items={data.walkIns ?? []} onComplete={(id) => void mutate({ action: "complete_walkin", id })}/></>}</section>}

      {section === "availability" && <section className="workspace-card"><h2>Manage availability · Example Clinic</h2><p>Manual and assistant plans use the same conflict check. Publishing adds open slots to the booking schedule.</p><form className="availability-form" onSubmit={(event) => { event.preventDefault(); void mutate({ action: "publish_slots", ...availability }); }}><label>Date<input required type="date" value={availability.date} onChange={(e) => setAvailability({ ...availability, date: e.target.value })}/></label><label>Start<input required type="time" value={availability.start} onChange={(e) => setAvailability({ ...availability, start: e.target.value })}/></label><label>End<input required type="time" value={availability.end} onChange={(e) => setAvailability({ ...availability, end: e.target.value })}/></label><label>Slot duration<select value={availability.duration} onChange={(e) => setAvailability({ ...availability, duration: Number(e.target.value) })}>{[15,20,30,45,60].map((value) => <option key={value} value={value}>{value} minutes</option>)}</select></label><button className="primary">Publish availability</button></form><details className="assistant-schedule"><summary>Use scheduling assistant</summary><form onSubmit={parseAssistant}><label htmlFor="schedule-request">Describe the schedule</label><textarea id="schedule-request" value={assistantText} onChange={(e) => setAssistantText(e.target.value)} placeholder="Add 30-minute slots tomorrow from 4 to 6 PM at Example Clinic."/><button className="secondary-button">Preview schedule</button><button type="button" className="text-action" onClick={() => setAssistantText("Add 30-minute slots tomorrow from 4 to 6 PM at Example Clinic.")}>Use example</button></form>{notice.includes("Preview ready") && <p className="success-message">Preview · Example Clinic · {availability.date} · {availability.start}–{availability.end} · {availability.duration} minutes. Publish above to add it.</p>}</details><h3>Open slots</h3><ul className="compact-list">{(data.open ?? []).slice(0, 12).map((slot) => <li key={slot.slotId}>{dateText(slot.startsAt)} · {slot.clinicName}</li>)}</ul></section>}

      {section === "doctors" && <section className="workspace-card"><h2>Campus affiliation requests</h2><p>Approving a fictional affiliation adds the doctor to this campus roster. Appointment history remains attached to its original visit.</p>{(data.affiliations ?? []).map((item) => <article className="approval-row" key={item.doctorName}><div><strong>{item.doctorName}</strong><p>Main campus · {item.status.replace("_"," ")}</p></div>{item.status === "pending" && <div className="actions"><button className="primary" onClick={() => void mutate({ action: "approve", doctorName: item.doctorName })}>Approve</button><button className="secondary-button" onClick={() => void mutate({ action: "request_changes", doctorName: item.doctorName })}>Request changes</button></div>}</article>)}</section>}

      {section === "staff" && <section className="workspace-card"><h2>Staff and shifts</h2><ul className="compact-list">{(data.staff ?? []).map((item) => <li key={item.name}><strong>{item.name}</strong> · {item.role} · {item.shift} · {item.status}</li>)}</ul><p className="muted">Leave and coverage are demo roster notes; external notifications are not sent.</p></section>}

      {(section === "finance" || section === "transactions") && <section className="workspace-card"><h2>Recorded transactions · PKR</h2><div className="segmented">{["patient_billing","staff_payroll","consultant_payout"].map((tab) => <button key={tab} className={financeTab === tab ? "segment-active" : "segment"} onClick={() => setFinanceTab(tab)}>{tab.replace("_"," ").replace("_"," ")}</button>)}</div><ul className="compact-list">{(data.ledger ?? []).filter((entry) => entry.description.toLowerCase().includes(financeTab.replaceAll("_"," ").split(" ")[0]) || financeTab === "patient_billing" && entry.description.startsWith("Consultation")).map((entry) => <li key={entry.description}><strong>PKR {entry.amountPKR.toLocaleString()}</strong> · {entry.description} · {entry.status}</li>)}</ul><p className="muted">Local demo ledger only. No money moves.</p></section>}

      {(section === "reports" || section === "assistant") && <section className="workspace-card"><h2>{section === "assistant" ? "Ask about campus visits" : "Campus visit report"}</h2>{section === "assistant" && <form className="inline-form" onSubmit={(e) => { e.preventDefault(); setNotice("Report is scoped to Demo Community Hospital · Main campus and uses recorded visit outcomes."); }}><label>Question<input defaultValue="Show cardiology visits this week by doctor"/></label><button className="primary">Show report</button></form>}<p>{data.campus} · {data.bookedVisits ?? 0} booked visits · {data.completedVisits ?? 0} completed visits</p><ul className="compact-list">{(data.byDoctor ?? []).map((row) => <li key={row.doctorName}><strong>{row.doctorName}</strong> · {row.specialty} · {row.completedVisits} completed visits</li>)}</ul>{!(data.byDoctor ?? []).length && <p className="empty-state">No completed campus visits yet. Complete a checked-in visit to populate this report.</p>}</section>}
    </section></div>}
  </main>;
}

function VisitList({ visits, actor, onAction }: { visits: Visit[]; actor: Actor; onAction: (id: string, action: string) => void }) {
  if (!visits.length) return <p className="empty-state">No visits in this view yet. A saved patient booking will appear here automatically.</p>;
  return <ul className="visit-list">{visits.map((visit) => <li key={visit.slotId}><div><strong>{visit.attendeeName}</strong><p>{visit.doctorName} · {visit.clinicName} · {dateText(visit.startsAt)}</p><p>Ref {visit.reference} · PKR {visit.consultationFeePKR.toLocaleString()} · <span className={`status status-${visit.status}`}>{visit.status.replace("_"," ")}</span></p><p>Source · {visit.source.replaceAll("_"," ")} · Activity · {visit.activity}</p></div><div className="actions">{visit.status === "confirmed" && <button className="secondary-button" onClick={() => onAction(visit.slotId,"check_in")}>Check in</button>}{visit.status === "checked_in" && <button className="primary" onClick={() => onAction(visit.slotId,"complete")}>Complete visit</button>}{visit.status === "completed" && <span className="status-text">Outcome recorded</span>}</div></li>)}</ul>;
}
function WalkInList({ items, onComplete }: { items: WalkIn[]; onComplete: (id: string) => void }) {
  if (!items.length) return <p className="muted">No campus walk-ins recorded.</p>;
  return <ul className="visit-list">{items.map((item) => <li key={item.id}><div><strong>{item.patientLabel} · Walk-in</strong><p>{item.department} · {item.doctorName} · {item.status}</p></div>{item.status !== "completed" && <button className="primary" onClick={() => onComplete(item.id)}>Complete visit</button>}</li>)}</ul>;
}
