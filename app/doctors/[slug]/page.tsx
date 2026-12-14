import Link from "next/link";
import { demoDirectoryEnabled } from "@/lib/directory-search";
export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "@/lib/demo-catalog";
import { TimePicker } from "./time-picker";

export default async function DoctorProfile({ params }: { params: Promise<{ slug: string }> }) {
  if (!demoDirectoryEnabled(process.env)) notFound();
  const { slug } = await params; const doctor = demoProviders.find((item) => item.key === slug); if (!doctor) notFound();
  const specialty = demoSpecialties.find((item) => item.id === doctor.specialty)!; const area = demoAreas.find((item) => item.id === doctor.area)!;
  const name = demoDoctorName(doctor);
  return <main className="shell sw-shell"><header className="site-header"><Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link><Link href="/doctors">Doctors</Link></header><Link className="back-link" href="/doctors">← Back to doctors</Link><div className="profile-layout"><section><article className="doctor-profile-card"><div className="doctor-avatar" aria-hidden="true">{doctor.firstName[0]}</div><div><p className="eyebrow">Fictional doctor</p><h1>{name}</h1><p className="lead">{specialty.label}</p><p>{doctor.clinic} · {area.label}, Lahore</p><p>In-person consultation · Fee shown at review</p></div></article><article className="info-card"><h2>About</h2><p>{name} provides fictional demo appointments in {area.label}.</p></article><article className="info-card"><h2>Qualifications</h2><p>Qualifications and experience are not recorded for this fictional provider.</p></article></section><TimePicker area={doctor.area} doctorName={name} specialty={doctor.specialty} times={doctor.times}/></div></main>;
}
