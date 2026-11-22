import Link from "next/link";
import { DoctorRoleChoice } from "./doctor-role-choice";

export default function DoctorEntry() {
  return (
    <main className="entry-shell entry-choice-shell entry-choice-shell-direct">
      <header className="entry-header">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">+</span>
          SWCare
        </Link>
        <Link className="header-back" href="/">← Back</Link>
      </header>
      <section className="role-grid" aria-label="Choose your doctor workspace">
        <DoctorRoleChoice role="hospital_admin">
          <span className="role-icon" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5">
              <path d="M14 54V25h13V12h10v13h13v29M8 54h48M22 34h2m-2 9h2m16-9h2m-2 9h2M29 54V43h6v11m-3-35v7m-4-3h8" />
            </svg>
          </span>
          <strong>Hospital</strong>
        </DoctorRoleChoice>
        <DoctorRoleChoice role="doctor">
          <span className="role-icon" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
              <path d="M25 12a14 14 0 1 0 14 0" />
              <path d="M25 12v9m14-9v9M32 40v7a9 9 0 0 0 18 0v-4" />
              <circle cx="54" cy="38" r="7" />
            </svg>
          </span>
          <strong>Independent Doctor</strong>
        </DoctorRoleChoice>
      </section>
    </main>
  );
}
