import Link from "next/link";
import { demoAreas, demoDoctorName, demoSpecialties } from "@/lib/demo-catalog";
import { demoDirectoryEnabled, searchDoctors } from "@/lib/directory-search";

export const dynamic = "force-dynamic";

export default function DoctorsDirectory({
  searchParams
}: {
  searchParams: Promise<{ specialty?: string; area?: string; doctorName?: string; mode?: string }>;
}) {
  return <Directory searchParams={searchParams} />;
}

async function Directory({
  searchParams
}: {
  searchParams: Promise<{ specialty?: string; area?: string; doctorName?: string; mode?: string }>;
}) {
  const params = await searchParams;
  if (!demoDirectoryEnabled(process.env)) {
    return (
      <main className="shell sw-shell">
        <Link href="/patient">Patient home</Link>
        <h1>Doctor directory</h1>
        <p role="status">Live MySQL doctor profiles are not available yet. Search open appointments from Patient home.</p>
      </main>
    );
  }

  const doctors = searchDoctors(params);
  return (
    <main className="shell sw-shell">
      <header className="site-header">
        <Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link>
        <nav className="patient-nav"><Link href="/patient">Patient home</Link><Link href="/hospitals">Hospitals</Link></nav>
        <span className="demo-label"><span />Fictional doctors</span>
      </header>
      <p className="eyebrow">Lahore · Provider directory</p>
      <h1>Doctors near you</h1>
      <p className="intro">Browse fictional providers and check current times in the shared demo schedule.</p>
      <form className="directory-filters" action="/doctors">
        <label>Doctor name<input name="doctorName" defaultValue={params.doctorName ?? ""} /></label>
        <label>Consultation mode
          <select name="mode" defaultValue={params.mode ?? ""}>
            <option value="">All supported modes</option>
            <option value="in-person">In person</option>
          </select>
        </label>
        <label>Specialty
          <select name="specialty" defaultValue={params.specialty ?? ""}>
            <option value="">All specialties</option>
            {demoSpecialties.map((specialty) => <option key={specialty.id} value={specialty.id}>{specialty.label}</option>)}
          </select>
        </label>
        <label>Area
          <select name="area" defaultValue={params.area ?? ""}>
            <option value="">All areas</option>
            {demoAreas.map((area) => <option key={area.id} value={area.id}>{area.label}</option>)}
          </select>
        </label>
        <button className="primary" type="submit">Filter</button>
      </form>
      {!doctors.length && <p role="status">No doctors match these filters. <Link href="/doctors">Clear filters</Link></p>}
      <div className="directory-list">
        {doctors.map((doctor) => {
          const specialty = demoSpecialties.find((item) => item.id === doctor.specialty)!;
          const area = demoAreas.find((item) => item.id === doctor.area)!;
          const name = demoDoctorName(doctor);
          return (
            <article className="directory-card" key={doctor.key}>
              <div className="avatar" aria-hidden="true">{doctor.firstName.slice(0, 1)}</div>
              <div>
                <p className="eyebrow">Fictional provider</p>
                <h2>{name}</h2>
                <p>{specialty.label} · {doctor.clinic} · {area.label}</p>
                <p>In-person consultation · Fee shown with available slots</p>
                <div className="actions">
                  <Link className="secondary-link" href={`/doctors/${doctor.key}`}>View profile</Link>
                  <Link className="primary-link" href={`/doctors/${doctor.key}`}>Book appointment</Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
