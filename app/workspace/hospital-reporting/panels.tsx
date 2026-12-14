import type { BedCapacity, HospitalOverview } from "../../../lib/hospital-reporting.ts";
import styles from "./panels.module.css";

/** Presentation only; callers must supply data from an authenticated, scoped service. */
export type ReportState<T> =
  | { status: "loading" | "unavailable" }
  | { status: "ready"; scopeKey: string; data: T };

function Status({ loading }: { loading: boolean }) {
  return (
    <p className={styles.status} role="status">
      {loading ? "Loading report…" : "Report unavailable. Refresh or check your access."}
    </p>
  );
}

function Metrics({ values }: { values: ReadonlyArray<readonly [string, string | number]> }) {
  return (
    <dl className={styles.metrics}>
      {values.map(([label, value]) => (
        <div className={styles.metric} key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function HospitalOverviewPanel({
  hospitalLabel,
  day,
  scopeKey,
  state
}: {
  hospitalLabel: string;
  day: string;
  scopeKey: string;
  state: ReportState<HospitalOverview>;
}) {
  const data = state.status === "ready" && state.scopeKey === scopeKey ? state.data : null;
  return (
    <section className={styles.panel}>
      <h2>Hospital overview</h2>
      <p>{hospitalLabel} · Organization-wide</p>
      {!data ? <Status loading={state.status === "loading"} /> : (
        <>
          <h3>Organization totals</h3>
          <Metrics values={[
            ["Branches (all)", data.branches],
            ["Departments (all)", data.departments],
            ["Registered patients", data.registeredPatients],
            ["Currently approved doctors", data.currentDoctors],
            ["Pending affiliations", data.pendingAffiliations]
          ]} />
          <h3>Scheduled activity — {day}</h3>
          <p>Asia/Karachi reporting day. Booking records include cancelled and replaced records. Waiting means arrived but consultation not started.</p>
          <Metrics values={[
            ["All booking records", data.bookingRecords],
            ["Completed visits", data.completedVisits],
            ["Waiting patients", data.waiting]
          ]} />
        </>
      )}
    </section>
  );
}

export function BranchBedsPanel({
  branchLabel,
  scopeKey,
  state
}: {
  branchLabel: string;
  scopeKey: string;
  state: ReportState<BedCapacity>;
}) {
  const data = state.status === "ready" && state.scopeKey === scopeKey ? state.data : null;
  return (
    <section className={styles.panel}>
      <h2>Ward and bed availability</h2>
      <p>{branchLabel} · Current occupancy snapshot</p>
      {!data ? <Status loading={state.status === "loading"} /> : (
        <>
          <Metrics values={[
            ["Total beds", data.total],
            ["Available beds", data.available],
            ["Occupied beds", data.occupied]
          ]} />
          {data.wards.length === 0 ? <p role="status">No bed records for this branch.</p> : data.wards.map((ward) => (
            <section key={ward.wardCode} className={styles.ward}>
              <h3>{ward.wardType === "ICU" ? "ICU" : "General ward"} · {ward.wardCode}</h3>
              <p>{ward.available} available · {ward.occupied} occupied</p>
              <ul className={styles.beds}>
                {ward.beds.map((bed) => (
                  <li
                    key={bed.bedNumber}
                    className={bed.available ? styles.free : styles.occupied}
                  >
                    <strong>Bed {bed.bedNumber}</strong>
                    <span>{bed.available ? "Available" : "Occupied"}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className={styles.note}>
            Availability is a snapshot, not a reservation. Wards without configured beds are not returned by the bed procedure.
          </p>
        </>
      )}
    </section>
  );
}
