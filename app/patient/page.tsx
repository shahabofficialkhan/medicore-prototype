import Link from "next/link";
import { BookingPanel } from "../booking-panel";
import { demoAreas, demoSpecialties } from "@/lib/demo-catalog";
import { demoDirectoryEnabled } from "@/lib/directory-search";

export const dynamic = "force-dynamic";

export default async function PatientHome({ searchParams }: { searchParams: Promise<{ area?: string; doctorName?: string; specialty?: string; date?: string; after?: string; slotId?: string }> }) {
  const params = await searchParams;
  const mysql = process.env.SWCARE_DB_DRIVER === "mysql";
  const demo = demoDirectoryEnabled(process.env);
  return <main className="shell sw-shell">
    <header className="site-header"><Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">+</span> SWCare</Link><nav className="patient-nav" aria-label="Patient navigation" style={{flexWrap:"wrap"}}><Link href="/doctors">Find a Doctor</Link><Link href="/hospitals">Find a Hospital</Link><Link href="/patient/profile">My Appointments</Link><Link href="/patient/profile">Patient Profile</Link></nav></header>
    <h1>Find the right care</h1><p className="intro">Search by doctor, specialty or location and choose an appointment.</p>
    {demo ? <><p className="demo-label">Fictional local demonstration · in-person visits</p><form className="directory-filters" action="/doctors"><label>Doctor name<input name="doctorName" placeholder="Search doctors" /></label><label>Area<select name="area"><option value="">All areas</option>{demoAreas.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label><button className="primary">Find a Doctor</button></form><section className="info-card"><h2>Browse by Specialty</h2><div className="actions" style={{flexWrap:"wrap"}}>{demoSpecialties.map(s=><Link key={s.id} className="secondary-link" href={`/doctors?specialty=${s.id}`}>{s.label}</Link>)}</div><Link href="/hospitals">Find a Hospital</Link></section><BookingPanel presetFilters={params} presetSlotId={typeof params.slotId === "string" ? params.slotId : undefined}/></> : mysql ? <><p className="info-card">Search the MySQL appointment schedule by recorded doctor or specialty in Lahore. Full doctor and hospital profiles are not yet available. Sign in before confirming an appointment.</p><BookingPanel mysqlMode /></> : <p role="status" className="info-card">The configured database driver is unavailable. No demonstration fallback is enabled.</p>}
  </main>;
}
