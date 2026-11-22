import Link from "next/link";
import { BookingPanel } from "../booking-panel";

export default async function PatientHome({ searchParams }: { searchParams: Promise<{ area?: string; doctorName?: string; specialty?: string; date?: string; after?: string; slotId?: string }> }) {
  const params = await searchParams;
  return <main className="shell sw-shell">
    <header className="site-header"><Link className="brand" href="/"><span className="brand-mark">+</span> SWCare</Link><nav className="patient-nav" aria-label="Patient navigation"><Link href="/doctors">Doctors</Link><Link href="/hospitals">Hospitals</Link><a href="#appointments">Appointments</a><Link href="/patient/profile">My profile</Link></nav><span className="demo-label"><span />Fictional demo · Lahore</span></header>
    <section className="sw-patient-hero"><div><p className="eyebrow">Patient home · Fictional Lahore demo</p><h1>Find care around your schedule.</h1><p>Describe what you need, or browse doctors and hospitals. Open times come from the shared demo schedule.</p></div><div className="browse-grid"><Link className="browse-card" href="/doctors"><span aria-hidden="true">✚</span><strong>Doctors</strong><small>Browse specialties and available times</small></Link><Link className="browse-card" href="/hospitals"><span aria-hidden="true">⌂</span><strong>Hospitals</strong><small>Explore the demo campus and roster</small></Link></div></section>
    <section id="appointments" className="patient-booking"><h2>Chat to book or search</h2><BookingPanel presetFilters={params} presetSlotId={params.slotId} /></section>
    <footer className="site-footer"><span>SWCare local prototype</span><span>Demo booking only · No real patient information</span></footer>
  </main>;
}
