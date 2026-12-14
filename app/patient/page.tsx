import Link from "next/link";
import { BookingPanel } from "../booking-panel";

export default async function PatientHome({ searchParams }: { searchParams: Promise<{ area?: string; doctorName?: string; specialty?: string; date?: string; after?: string; slotId?: string }> }) {
  const params = await searchParams;
  const mysqlMode = process.env.SWCARE_DB_DRIVER === "mysql";
  return (
    <main className="shell sw-shell patient-choice-shell">
      <header className="patient-choice-header">
        <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">+</span> SWCare</Link>
      </header>
      {!mysqlMode ? (
        <section className="patient-choice-grid" aria-label="Browse care options">
          <Link className="patient-choice-card" href="/doctors">
            <span aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4"><path d="M25 12a14 14 0 1 0 14 0" /><path d="M25 12v9m14-9v9M32 40v7a9 9 0 0 0 18 0v-4" /><circle cx="54" cy="38" r="7" /></svg></span>
            <strong>Doctors</strong>
          </Link>
          <Link className="patient-choice-card" href="/hospitals">
            <span aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"><path d="M14 54V25h13V12h10v13h13v29M8 54h48M22 34h2m-2 9h2m16-9h2m-2 9h2M29 54V43h6v11m-3-35v7m-4-3h8" /></svg></span>
            <strong>Hospitals</strong>
          </Link>
        </section>
      ) : (
        <p className="eyebrow">Fictional MySQL schedule · Lahore city-level search</p>
      )}
      <BookingPanel
        compact
        mysqlMode={mysqlMode}
        presetFilters={mysqlMode ? undefined : params}
        presetSlotId={mysqlMode ? undefined : params.slotId}
      />
    </main>
  );
}
