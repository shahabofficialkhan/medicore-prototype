import Link from "next/link";
import { notFound } from "next/navigation";
import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "@/lib/demo-catalog";
import { demoDirectoryEnabled } from "@/lib/directory-search";
import { TimePicker } from "./time-picker";
import { listMysqlDoctorDirectory } from "@/lib/mysql-patient-directory";

export const dynamic = "force-dynamic";

export default async function DoctorProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (process.env.SWCARE_DB_DRIVER === "mysql") {
    let entries: Awaited<ReturnType<typeof listMysqlDoctorDirectory>>;
    try {
      entries = await listMysqlDoctorDirectory({ doctorCode: slug });
    } catch (error) {
      console.error("MySQL doctor profile query failed.", error);
      return (
        <main className="shell sw-shell">
          <Link href="/doctors">Back to doctors</Link>
          <h1>Doctor profile</h1>
          <p role="alert">Live doctor records are temporarily unavailable. Please try again.</p>
        </main>
      );
    }
    if (!entries.length) notFound();
    const doctor = entries[0];
    return (
      <main className="shell sw-shell">
        <header className="site-header">
          <Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link>
          <Link href="/doctors">Doctors</Link>
        </header>
        <Link className="back-link" href="/doctors">← Back to doctors</Link>
        <section className="doctor-profile-card">
          <div className="doctor-avatar" aria-hidden="true">{doctor.professionalName.slice(0, 1)}</div>
          <div>
            <p className="eyebrow">Recorded provider profile</p>
            <h1>{doctor.professionalName}</h1>
            <p className="lead">{[...new Set(entries.map((entry) => entry.specialtyTitle).filter((value): value is string => value !== null))].join(" · ") || "No specialty recorded"}</p>
          </div>
        </section>
        <section className="info-card">
          <h2>Recorded consultation locations and modes</h2>
          <ul className="visit-list">
            {entries.map((entry) => {
              const search = new URLSearchParams({
                doctorName: entry.professionalName,
                mode: entry.consultationMode
              });
              if (entry.specialtyTitle) search.set("specialty", entry.specialtyTitle);
              if (entry.consultationMode === "IN_PERSON") {
                if (entry.city) search.set("area", entry.city);
                if (entry.locationId) search.set("locationId", entry.locationId);
                search.set("locationLabel", entry.locationName);
              }
              return (
                <li key={`${entry.locationId ?? "online"}|${entry.consultationMode}|${entry.specialtyCode ?? ""}`}>
                  <div>
                    <strong>{entry.consultationMode === "ONLINE" ? "Online consultation" : entry.locationName}</strong>
                    {entry.consultationMode === "IN_PERSON" && <p>{[entry.street, entry.city].filter(Boolean).join(", ")}</p>}
                    {entry.hospitalName && <p>{entry.hospitalName}{entry.branchName ? ` · ${entry.branchName}` : ""}{entry.departmentName ? ` · ${entry.departmentName}` : ""}</p>}
                    <p>{entry.specialtyTitle ?? "No specialty recorded"}</p>
                    <Link className="primary-link" href={`/patient?${search.toString()}`}>See available times</Link>
                  </div>
                </li>
              );
            })}
          </ul>
          <p>Only recorded information is shown. Qualifications, experience, ratings and fees are not supplied by this directory.</p>
        </section>
      </main>
    );
  }
  if (!demoDirectoryEnabled(process.env)) notFound();
  const doctor = demoProviders.find((item) => item.key === slug); if (!doctor) notFound();
  const specialty = demoSpecialties.find((item) => item.id === doctor.specialty)!; const area = demoAreas.find((item) => item.id === doctor.area)!;
  const name = demoDoctorName(doctor);
  return <main className="shell sw-shell"><header className="site-header"><Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link><Link href="/doctors">Doctors</Link></header><Link className="back-link" href="/doctors">← Back to doctors</Link><div className="profile-layout"><section><article className="doctor-profile-card"><div className="doctor-avatar" aria-hidden="true">{doctor.firstName[0]}</div><div><p className="eyebrow">Fictional doctor</p><h1>{name}</h1><p className="lead">{specialty.label}</p><p>{doctor.clinic} · {area.label}, Lahore</p><p>In-person consultation · Fee shown at review</p></div></article><article className="info-card"><h2>About</h2><p>{name} provides fictional demo appointments in {area.label}.</p></article><article className="info-card"><h2>Qualifications</h2><p>Qualifications and experience are not recorded for this fictional provider.</p></article></section><TimePicker area={doctor.area} doctorName={name} specialty={doctor.specialty}/></div></main>;
}
