import Link from "next/link";

export default function RoleEntry() {
  return (
    <main className="entry-shell entry-choice-shell entry-choice-shell-direct">
      <header className="entry-header">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">+</span>
          SWCare
        </Link>
      </header>
      <section className="role-grid" aria-label="Choose your workspace">
        <Link className="role-card" href="/patient">
          <span className="role-icon" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
              <circle cx="32" cy="19" r="10" />
              <path d="M12 55c0-12 9-21 20-21s20 9 20 21" />
            </svg>
          </span>
          <strong>Patient</strong>
        </Link>
        <Link className="role-card" href="/doctor-entry">
          <span className="role-icon" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
              <path d="M25 12a14 14 0 1 0 14 0" />
              <path d="M25 12v9m14-9v9M32 40v7a9 9 0 0 0 18 0v-4" />
              <circle cx="54" cy="38" r="7" />
            </svg>
          </span>
          <strong>Doctor</strong>
        </Link>
      </section>
    </main>
  );
}
