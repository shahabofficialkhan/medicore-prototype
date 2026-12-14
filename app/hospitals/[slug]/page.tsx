import Link from "next/link";
import { notFound } from "next/navigation";
import { getWorkspaceStore } from "@/lib/workspace-store";
import { demoAreas, demoDoctorName, demoProviders, demoSpecialties } from "@/lib/demo-catalog";
import { listMysqlHospitalDirectory } from "@/lib/mysql-patient-directory";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function HospitalProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (process.env.SWCARE_DB_DRIVER === "mysql") {
    let entries: Awaited<ReturnType<typeof listMysqlHospitalDirectory>>;
    try {
      entries = await listMysqlHospitalDirectory({ hospitalCode: slug });
    } catch (error) {
      console.error("MySQL hospital profile query failed.", error);
      return (
        <main className="shell sw-shell">
          <Link href="/hospitals">Back to hospitals</Link>
          <h1>Hospital profile</h1>
          <p role="alert">Live hospital records are temporarily unavailable. Please try again.</p>
        </main>
      );
    }
    if (!entries.length) notFound();
    const hospital = entries[0];
    const branches = [...new Map(entries.filter(
      (entry): entry is typeof entry & { branchId: string; branchName: string } =>
        entry.branchId !== null && entry.branchName !== null
    ).map((entry) => [entry.branchId, entry])).values()];
    const roster = [...new Map(entries.filter(
      (entry): entry is typeof entry & { doctorId: string; professionalName: string } =>
        entry.doctorId !== null && entry.professionalName !== null
    ).map((entry) => [`${entry.doctorId}|${entry.specialtyCode ?? ""}|${entry.branchId ?? ""}`, entry])).values()];
    return (
      <main className="shell sw-shell">
        <header className="site-header">
          <Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link>
          <Link href="/hospitals">Hospitals</Link>
        </header>
        <Link className="back-link" href="/hospitals">← Back to hospitals</Link>
        <section className="hospital-cover">
          <p className="eyebrow">Active hospital profile</p>
          <h1>{hospital.hospitalName}</h1>
          <p>{[hospital.hospitalStreet, hospital.hospitalCity, hospital.hospitalPostalDetails].filter(Boolean).join(", ")}</p>
        </section>
        <div className="profile-layout">
          <section>
            <article className="info-card">
              <h2>Active branches and departments</h2>
              {branches.length ? branches.map((branch) => {
                const departments = [...new Set(entries.filter((entry) => entry.branchId === branch.branchId)
                  .map((entry) => entry.departmentName).filter((value): value is string => value !== null))];
                return (
                  <div className="roster-row" key={branch.branchId}>
                    <strong>{branch.branchName}</strong>
                    <p>{[branch.branchStreet, branch.branchCity, branch.branchPostalDetails].filter(Boolean).join(", ")}</p>
                    <p>{departments.join(", ") || "No active department recorded"}</p>
                  </div>
                );
              }) : <p>No active branches are recorded.</p>}
            </article>
          </section>
          <aside className="pick-time-card">
            <h2>Currently approved doctors</h2>
            {roster.map((entry) => (
              <div className="roster-row" key={`${entry.doctorId}|${entry.specialtyCode ?? ""}|${entry.branchId ?? ""}`}>
                <strong>{entry.professionalName}</strong>
                <p>{entry.specialtyTitle ?? "No specialty recorded"} · {entry.branchName ?? "Branch not recorded"}{entry.departmentName ? ` · ${entry.departmentName}` : ""}</p>
                {entry.affiliationArrangement && <p>Affiliation · {entry.affiliationArrangement}</p>}
                <Link className="primary-link" href={`/doctors/${encodeURIComponent(entry.doctorId)}`}>View recorded profile</Link>
              </div>
            ))}
            {!roster.length && <p>No current approved affiliations are recorded.</p>}
          </aside>
        </div>
      </main>
    );
  }
  if (process.env.SWCARE_DB_DRIVER !== "sqlite" || process.env.NODE_ENV === "production") notFound();

  if (slug !== "demo-community") notFound();
  const roster = getWorkspaceStore().publicRoster().flatMap((item) => {
    const doctor = demoProviders.find((candidate) => demoDoctorName(candidate) === item.doctorName);
    if (!doctor) return [];
    const specialty = demoSpecialties.find((candidate) => candidate.id === doctor.specialty)?.label ?? "Doctor";
    const area = demoAreas.find((candidate) => candidate.id === doctor.area)?.id ?? "johar-town";
    return [{ doctor, specialty, area, name: item.doctorName }];
  });
  return <main className="shell sw-shell"><header className="site-header"><Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link><Link href="/hospitals">Hospitals</Link></header><Link className="back-link" href="/hospitals">← Back to hospitals</Link><section className="hospital-cover"><p className="eyebrow">Fictional demo campus</p><h1>Demo Community Hospital</h1><p>Johar Town, Lahore · Outpatient care</p></section><div className="profile-layout"><section><article className="info-card"><h2>About the campus</h2><p>A sample Lahore campus used to rehearse connected patient booking, reception check-in, and provider visit outcomes.</p></article><article className="info-card"><h2>Departments</h2><p>General Medicine · ENT · Pediatrics</p></article><article className="info-card"><h2>Visiting information</h2><p>Fictional OPD hours · 9:00 AM–7:00 PM · PKT</p></article></section><aside className="pick-time-card"><h2>Approved doctors</h2>{roster.map(({ doctor, specialty, area, name }) => <div className="roster-row" key={doctor.key}><strong>{name}</strong><p>{specialty} · Main campus</p><div className="actions"><Link className="secondary-link" href={`/doctors/${doctor.key}`}>View profile</Link><Link className="primary-link" href={`/patient?area=${area}&doctorName=${encodeURIComponent(name)}&specialty=${doctor.specialty}`}>See times</Link></div></div>)}{!roster.length && <p>No approved doctors are listed yet.</p>}<p className="demo-disclosure">Campus roster is fictional and controlled by the demo approval workspace.</p></aside></div></main>;
}
