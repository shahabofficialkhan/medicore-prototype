import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedProfile } from "@/lib/provider-store";
import styles from "../../provider-ui.module.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function ProviderPage({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.SWCARE_DB_DRIVER !== "sqlite" || process.env.NODE_ENV === "production") notFound();

  const { id } = await params;
  const profile = getPublishedProfile(id);
  if (!profile) notFound();
  const label = profile.kind === "hospital" ? "Hospital" : "Doctor";
  return (
    <>
      <Link href={profile.kind === "doctor" ? "/providers" : "/providers?kind=hospital"}>Back to {label.toLowerCase()} directory</Link>
      <article className={styles.profile} data-theme={profile.theme}>
        <div className={styles.profileTop}>
          {profile.photo && <img className={styles.photo} src={profile.photo} width="120" height="120" alt="" />}
          <div>
            <p>{label} · Fictional demo</p>
            <h1>{profile.name}</h1>
            <p>{profile.specialty} · {profile.area}</p>
          </div>
        </div>
        <section>
          <h2>About</h2>
          <p className={styles.description}>{profile.description}</p>
        </section>
      </article>
    </>
  );
}
