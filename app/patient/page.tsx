import Link from "next/link";
import { BookingPanel } from "../booking-panel";
import { demoAreas, demoSpecialties } from "@/lib/demo-catalog";
import { demoDirectoryEnabled } from "@/lib/directory-search";

export const dynamic = "force-dynamic";

export default async function PatientHome({ searchParams }: { searchParams: Promise<{ area?: string; doctorName?: string; specialty?: string; date?: string; after?: string; slotId?: string }> }) {
  const params = await searchParams;
  const mysqlMode = process.env.SWCARE_DB_DRIVER === "mysql";
  const demoMode = demoDirectoryEnabled(process.env);
  return (
    <main className="shell sw-shell">
      <header className="site-header">
        <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">+</span> SWCare</Link>
        <nav className="patient-nav" aria-label="Patient navigation">
          <Link href="/doctors">Find a doctor</Link>
          <Link href="/hospitals">Find a hospital</Link>
          <Link href="/patient/profile">My appointments and profile</Link>
        </nav>
      </header>
      <h1>Find the right care</h1>
      <p className="intro">Search by doctor, specialty, location, or date and choose an available appointment.</p>
      {demoMode ? (
        <>
          <p className="demo-label">Fictional local demonstration · in-person visits</p>
          <form className="directory-filters" action="/doctors">
            <label>Doctor name<input name="doctorName" placeholder="Search doctors" /></label>
            <label>Area
              <select name="area" defaultValue="">
                <option value="">All areas</option>
                {demoAreas.map((area) => <option key={area.id} value={area.id}>{area.label}</option>)}
              </select>
            </label>
            <button className="primary" type="submit">Find a doctor</button>
          </form>
          <section className="info-card">
            <h2>Browse by specialty</h2>
            <div className="actions">
              {demoSpecialties.map((specialty) => (
                <Link key={specialty.id} className="secondary-link" href={`/doctors?specialty=${specialty.id}`}>
                  {specialty.label}
                </Link>
              ))}
            </div>
          </section>
          <BookingPanel
            presetFilters={params}
            presetSlotId={typeof params.slotId === "string" ? params.slotId : undefined}
          />
        </>
      ) : mysqlMode ? (
        <>
          <p className="info-card">
            Search recorded doctors and open appointments in the MySQL schedule. Live doctor and hospital
            profiles are not available yet. Sign in with a patient account before confirming a booking.
          </p>
          <BookingPanel mysqlMode />
        </>
      ) : (
        <p role="status" className="info-card">The configured database driver is unavailable. No demonstration fallback is enabled.</p>
      )}
    </main>
  );
}
