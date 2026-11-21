import Link from "next/link";
import { BookingPanel } from "./booking-panel";

export default function Home() {
  return (
    <main className="shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="MediCore home">
          <span className="brand-mark" aria-hidden="true">+</span>
          MediCore
        </a>
        <span className="demo-label"><span aria-hidden="true" /> Fictional demo · Lahore</span>
      </header>

      <div className="hero">
        <p className="eyebrow">Doctor appointments</p>
        <h1>Find a nearby doctor when time matters.</h1>
        <p className="intro">Search available appointments in Lahore and get a booking reference when your time is reserved.</p>
      </div>

      <BookingPanel />

      <nav className="site-footer" aria-label="Provider directory">
        <Link href="/providers">Doctors</Link>
        <Link href="/providers?kind=hospital">Hospitals</Link>
        <Link href="/provider-desk">Provider desk</Link>
      </nav>

      <footer className="site-footer">
        <span>MediCore prototype</span>
        <span>Demo appointments use fictional doctors, clinics and patients.</span>
      </footer>
    </main>
  );
}
