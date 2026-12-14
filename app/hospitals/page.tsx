import Link from "next/link";
import { demoDirectoryEnabled } from "@/lib/directory-search";
export const dynamic = "force-dynamic";

export default async function HospitalsDirectory({searchParams}: {searchParams: Promise<{q?:string}>}) {
  if (!demoDirectoryEnabled(process.env)) return <main className="shell sw-shell"><Link href="/patient">Patient home</Link><h1>Hospitals</h1><p role="status">Live MySQL hospital directory is not available yet.</p></main>;
  const q=(await searchParams).q ?? "";
  const matches="demo community hospital johar town lahore".includes(q.trim().toLowerCase());
  return <main className="shell sw-shell"><header className="site-header"><Link className="brand" href="/patient"><span className="brand-mark">+</span> SWCare</Link><nav className="patient-nav"><Link href="/doctors">Doctors</Link><Link href="/patient">Patient home</Link></nav><span className="demo-label"><span />Fictional facilities</span></header><p className="eyebrow">Lahore · Hospital directory</p><h1>Hospitals and campuses</h1><p className="intro">Explore demo hospital details and its approved doctor roster.</p><form className="directory-filters" action="/hospitals"><label>Hospital or area<input name="q" defaultValue={q}/></label><button className="primary">Search</button></form>{matches ? <article className="directory-card"><div className="hospital-mark" aria-hidden="true">⌂</div><div><p className="eyebrow">Fictional hospital · Main campus</p><h2>Demo Community Hospital</h2><p>Johar Town, Lahore · General Medicine · ENT · Pediatrics</p><p>OPD appointments and visit activity are connected to the local demo schedule.</p><Link className="primary-link" href="/hospitals/demo-community">View details</Link></div></article> : <p role="status">No matching fictional hospitals.</p>}</main>;
}
