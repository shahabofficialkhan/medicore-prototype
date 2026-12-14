import Link from "next/link";
import { demoAreas, demoDoctorName, demoSpecialties } from "@/lib/demo-catalog";
import { demoDirectoryEnabled, searchDoctors } from "@/lib/directory-search";
import { listMysqlDoctorDirectory } from "@/lib/mysql-patient-directory";
import { validateMysqlDoctorDirectoryFilters } from "@/lib/mysql-directory-filters";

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
    if (process.env.SWCARE_DB_DRIVER === "mysql") {
      const filters = new URLSearchParams();
      if (params.area) filters.set("city", params.area);
      if (params.doctorName) filters.set("doctorName", params.doctorName);
      if (params.specialty) filters.set("specialty", params.specialty);
      const rawMode = params.mode?.trim().toLocaleUpperCase();
      const mode = rawMode === "IN-PERSON" ? "IN_PERSON" : rawMode;
      if (mode) filters.set("mode", mode);
      const validation = validateMysqlDoctorDirectoryFilters(filters);
      if (!validation.ok) {
        return (
          <main className="shell sw-shell">
            <Link href="/patient">Patient home</Link>
            <h1>Doctor directory</h1>
            <p role="alert">{validation.error}</p>
            <Link href="/doctors">Clear filters</Link>
          </main>
        );
      }

      try {
        const doctors = await listMysqlDoctorDirectory(validation.filters);
        return (
          <main className="shell sw-shell">
            <header className="site-header">
              <Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link>
              <nav className="patient-nav"><Link href="/patient">Patient home</Link><Link href="/hospitals">Hospitals</Link></nav>
              <span className="demo-label"><span />MySQL records</span>
            </header>
            <p className="eyebrow">Recorded provider directory</p>
            <h1>Find a doctor</h1>
            <p className="intro">Only doctors with future eligible schedules and recorded specialties or sites appear. Online schedules are not city-filtered.</p>
            <form className="directory-filters" action="/doctors">
              <label>Doctor name<input name="doctorName" maxLength={255} defaultValue={params.doctorName ?? ""} /></label>
              <label>Specialty<input name="specialty" maxLength={255} defaultValue={params.specialty ?? ""} /></label>
              <label>Consultation mode
                <select name="mode" defaultValue={mode ?? ""}>
                  <option value="">All available modes</option>
                  <option value="IN_PERSON">In person</option>
                  <option value="ONLINE">Online</option>
                </select>
              </label>
              {mode !== "ONLINE" && <label>City<input name="area" maxLength={255} defaultValue={params.area ?? ""} /></label>}
              <button className="primary" type="submit">Search</button>
            </form>
            {!doctors.length && <p role="status">No providers match these recorded filters.</p>}
            <div className="directory-list">
              {doctors.map((doctor) => {
                const booking = new URLSearchParams({
                  doctorName: doctor.professionalName,
                  mode: doctor.consultationMode
                });
                if (doctor.specialtyTitle) booking.set("specialty", doctor.specialtyTitle);
                if (doctor.consultationMode === "IN_PERSON") {
                  if (doctor.city) booking.set("area", doctor.city);
                  if (doctor.locationId) booking.set("locationId", doctor.locationId);
                  booking.set("locationLabel", doctor.locationName);
                }
                return (
                  <article className="directory-card" key={`${doctor.doctorId}|${doctor.locationId ?? "online"}|${doctor.consultationMode}|${doctor.specialtyCode ?? ""}`}>
                    <div className="avatar" aria-hidden="true">{doctor.professionalName.slice(0, 1)}</div>
                    <div>
                      <p className="eyebrow">{doctor.consultationMode === "ONLINE" ? "Online consultation" : "In-person location"}</p>
                      <h2>{doctor.professionalName}</h2>
                      <p>{doctor.specialtyTitle ?? "No specialty recorded"} · {doctor.locationName}</p>
                      {doctor.consultationMode === "IN_PERSON" && <p>{[doctor.street, doctor.city].filter(Boolean).join(", ")}</p>}
                      {doctor.hospitalName && <p>{doctor.hospitalName}{doctor.branchName ? ` · ${doctor.branchName}` : ""}{doctor.departmentName ? ` · ${doctor.departmentName}` : ""}</p>}
                      <div className="actions">
                        <Link className="secondary-link" href={`/doctors/${encodeURIComponent(doctor.doctorId)}`}>View profile</Link>
                        <Link className="primary-link" href={`/patient?${booking.toString()}`}>See available times</Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </main>
        );
      } catch (error) {
        console.error("MySQL doctor directory page failed.", error);
        return (
          <main className="shell sw-shell">
            <Link href="/patient">Patient home</Link>
            <h1>Doctor directory</h1>
            <p role="alert">Live doctor records are temporarily unavailable. Please try again.</p>
          </main>
        );
      }
    }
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
