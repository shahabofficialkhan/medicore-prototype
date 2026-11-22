import Link from "next/link";

export default function RoleEntry() {
  return <main className="entry-shell">
    <header className="site-header"><Link className="brand" href="/"><span className="brand-mark">+</span> SWCare</Link><span className="demo-label"><span />Fictional demo · Lahore</span></header>
    <section className="entry-hero">
      <p className="eyebrow">Care, connected</p>
      <h1>Good care starts with a clear next step.</h1>
      <p>Find a nearby doctor, manage a practice, or coordinate care at a hospital campus.</p>
    </section>
    <section className="role-grid" aria-label="Choose your workspace">
      <Link className="role-card" href="/patient"><span className="role-icon" aria-hidden="true">♡</span><span><strong>Patient</strong><small>Find a doctor and book a visit</small></span><span aria-hidden="true">→</span></Link>
      <Link className="role-card" href="/doctor-entry"><span className="role-icon" aria-hidden="true">✚</span><span><strong>Doctor</strong><small>Continue to a clinical workspace</small></span><span aria-hidden="true">→</span></Link>
    </section>
    <p className="demo-disclosure">SWCare prototype · All people, facilities, schedules, and financial entries are fictional demo data.</p>
  </main>;
}
