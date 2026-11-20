import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./provider-ui.module.css";

export function ProviderFrame({ children }: { children: ReactNode }) {
  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">MediCore</Link>
        <nav aria-label="Provider navigation">
          <Link href="/providers">Doctors</Link>
          <Link href="/providers?kind=hospital">Hospitals</Link>
          <Link href="/provider-desk">Provider desk</Link>
        </nav>
      </header>
      {children}
    </main>
  );
}
