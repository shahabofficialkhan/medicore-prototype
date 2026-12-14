import Link from "next/link";
import { demoDirectoryEnabled } from "@/lib/directory-search";
import { listMysqlHospitalDirectory } from "@/lib/mysql-patient-directory";
import { validateMysqlHospitalDirectoryFilters } from "@/lib/mysql-directory-filters";

export const dynamic = "force-dynamic";

export default async function HospitalsDirectory({
  searchParams
}: {
  searchParams: Promise<{ q?: string; city?: string }>;
}) {
  if (!demoDirectoryEnabled(process.env)) {
    if (process.env.SWCARE_DB_DRIVER === "mysql") {
      const params = await searchParams;
      const filters = new URLSearchParams();
      if (params.q) filters.set("name", params.q);
      if (params.city) filters.set("city", params.city);
      const validation = validateMysqlHospitalDirectoryFilters(filters);
      if (!validation.ok) {
        return (
          <main className="shell sw-shell">
            <Link href="/patient">Patient home</Link>
            <h1>Hospital directory</h1>
            <p role="alert">{validation.error}</p>
            <Link href="/hospitals">Clear filters</Link>
          </main>
        );
      }

      try {
        const hospitals = await listMysqlHospitalDirectory(validation.filters);
        const hospitalGroups = [...new Map(hospitals.map((hospital) => [hospital.hospitalId, hospital])).values()];
        return (
          <main className="shell sw-shell">
            <header className="site-header">
              <Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link>
              <nav className="patient-nav"><Link href="/doctors">Doctors</Link><Link href="/patient">Patient home</Link></nav>
              <span className="demo-label"><span />MySQL records</span>
            </header>
            <p className="eyebrow">Active hospital directory</p>
            <h1>Hospitals and branches</h1>
            <p className="intro">Only active organizations, branches and currently approved doctor affiliations are listed.</p>
            <form className="directory-filters" action="/hospitals">
              <label>Hospital name<input name="q" maxLength={255} defaultValue={params.q ?? ""} /></label>
              <label>Branch city<input name="city" maxLength={255} defaultValue={params.city ?? ""} /></label>
              <button className="primary" type="submit">Search</button>
            </form>
            {!hospitalGroups.length && <p role="status">No active hospitals match these recorded filters.</p>}
            <div className="directory-list">
              {hospitalGroups.map((hospital) => {
                const branches = [...new Set(hospitals.filter((entry) => entry.hospitalId === hospital.hospitalId)
                  .map((entry) => entry.branchName).filter((value): value is string => value !== null))];
                const doctors = [...new Set(hospitals.filter((entry) => entry.hospitalId === hospital.hospitalId)
                  .map((entry) => entry.professionalName).filter((value): value is string => value !== null))];
                return (
                  <article className="directory-card" key={hospital.hospitalId}>
                    <div className="hospital-mark" aria-hidden="true">⌂</div>
                    <div>
                      <p className="eyebrow">Active hospital</p>
                      <h2>{hospital.hospitalName}</h2>
                      <p>{[hospital.hospitalStreet, hospital.hospitalCity, hospital.hospitalPostalDetails].filter(Boolean).join(", ")}</p>
                      <p>Active branches · {branches.join(", ") || "No active branch recorded"}</p>
                      <p>Currently approved roster · {doctors.join(", ") || "No current approved affiliations recorded"}</p>
                      <Link className="primary-link" href={`/hospitals/${encodeURIComponent(hospital.hospitalId)}`}>View hospital profile</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </main>
        );
      } catch (error) {
        console.error("MySQL hospital directory page failed.", error);
        return (
          <main className="shell sw-shell">
            <Link href="/patient">Patient home</Link>
            <h1>Hospital directory</h1>
            <p role="alert">Live hospital records are temporarily unavailable. Please try again.</p>
          </main>
        );
      }
    }
    return (
      <main className="shell sw-shell">
        <Link href="/patient">Patient home</Link>
        <h1>Hospital directory</h1>
        <p role="status">Live MySQL hospital profiles are not available yet.</p>
      </main>
    );
  }

  const query = (await searchParams).q?.trim().toLocaleLowerCase() ?? "";
  const matches = "demo community hospital johar town lahore".includes(query);
  return (
    <main className="shell sw-shell">
      <header className="site-header">
        <Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link>
        <nav className="patient-nav"><Link href="/doctors">Doctors</Link><Link href="/patient">Patient home</Link></nav>
        <span className="demo-label"><span />Fictional facilities</span>
      </header>
      <p className="eyebrow">Lahore · Hospital directory</p>
      <h1>Hospitals and campuses</h1>
      <p className="intro">Explore fictional demo facilities and their local roster.</p>
      <form className="directory-filters" action="/hospitals">
        <label>Hospital or area<input name="q" defaultValue={query} /></label>
        <button className="primary" type="submit">Search</button>
      </form>
      {matches ? (
        <article className="directory-card">
          <div className="hospital-mark" aria-hidden="true">⌂</div>
          <div>
            <p className="eyebrow">Fictional hospital · Main campus</p>
            <h2>Demo Community Hospital</h2>
            <p>Johar Town, Lahore · General Medicine · ENT · Pediatrics</p>
            <p>OPD appointments and visit activity are connected to the local demo schedule.</p>
            <Link className="primary-link" href="/hospitals/demo-community">View details</Link>
          </div>
        </article>
      ) : <p role="status">No matching fictional hospitals.</p>}
    </main>
  );
}
