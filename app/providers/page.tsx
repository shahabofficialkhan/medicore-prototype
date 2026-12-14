import Link from "next/link";
import { notFound } from "next/navigation";
import { listPublishedProfiles } from "@/lib/provider-store";
import styles from "../provider-ui.module.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function ProvidersPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  if (process.env.SWCARE_DB_DRIVER !== "sqlite" || process.env.NODE_ENV === "production") notFound();

  const kind = (await searchParams).kind === "hospital" ? "hospital" : "doctor";
  const profiles = listPublishedProfiles(kind);
  const label = kind === "hospital" ? "Hospitals" : "Doctors";
  return (
    <>
      <h1>{label} in Lahore</h1>
      <p className={styles.muted}>Published profiles in the fictional SWCare demo.</p>
      <nav className={styles.tabs} aria-label="Directory">
        <Link aria-current={kind === "doctor" ? "page" : undefined} href="/providers">Doctors</Link>
        <Link aria-current={kind === "hospital" ? "page" : undefined} href="/providers?kind=hospital">Hospitals</Link>
      </nav>
      {profiles.length > 0 ? (
        <ul className={styles.cards}>
          {profiles.map(profile => (
            <li key={profile.id} className={styles.card}>
              <h2><Link href={`/providers/${profile.id}`}>{profile.name}</Link></h2>
              <p>{profile.specialty} · {profile.area}</p>
            </li>
          ))}
        </ul>
      ) : <p className={styles.card}>No {label.toLowerCase()} have been published yet.</p>}
    </>
  );
}
