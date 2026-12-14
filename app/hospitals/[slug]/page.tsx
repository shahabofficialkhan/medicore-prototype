import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspaceStore } from "@/lib/workspace-store";
import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "@/lib/demo-catalog";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function HospitalProfile({ params }: { params: Promise<{ slug: string }> }) {
  if (process.env.SWCARE_DB_DRIVER !== "sqlite" || process.env.NODE_ENV === "production") notFound();

  const { slug } = await params; if (slug !== "demo-community") notFound();
  const roster = getWorkspaceStore().publicRoster().flatMap((item) => {
    const doctor = demoProviders.find((candidate) => demoDoctorName(candidate) === item.doctorName);
    if (!doctor) return [];
    const specialty = demoSpecialties.find((candidate) => candidate.id === doctor.specialty)?.label ?? "Doctor";
    const area = demoAreas.find((candidate) => candidate.id === doctor.area)?.id ?? "johar-town";
    return [{ doctor, specialty, area, name: item.doctorName }];
  });
  return <main className="shell sw-shell"><header className="site-header"><Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link><Link href="/hospitals">Hospitals</Link></header><Link className="back-link" href="/hospitals">← Back to hospitals</Link><section className="hospital-cover"><p className="eyebrow">Fictional demo campus</p><h1>Demo Community Hospital</h1><p>Johar Town, Lahore · Outpatient care</p></section><div className="profile-layout"><section><article className="info-card"><h2>About the campus</h2><p>A sample Lahore campus used to rehearse connected patient booking, reception check-in, and provider visit outcomes.</p></article><article className="info-card"><h2>Departments</h2><p>General Medicine · ENT · Pediatrics</p></article><article className="info-card"><h2>Visiting information</h2><p>Fictional OPD hours · 9:00 AM–7:00 PM · PKT</p></article></section><aside className="pick-time-card"><h2>Approved doctors</h2>{roster.map(({ doctor, specialty, area, name }) => <div className="roster-row" key={doctor.key}><strong>{name}</strong><p>{specialty} · Main campus</p><div className="actions"><Link className="secondary-link" href={`/doctors/${doctor.key}`}>View profile</Link><Link className="primary-link" href={`/patient?area=${area}&doctorName=${encodeURIComponent(name)}&specialty=${doctor.specialty}`}>See times</Link></div></div>)}{!roster.length && <p>No approved doctors are listed yet.</p>}<p className="demo-disclosure">Campus roster is fictional and controlled by the demo approval workspace.</p></aside></div></main>;
}
