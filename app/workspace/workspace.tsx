"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { BedCapacity, HospitalOverview } from "../../lib/hospital-reporting.ts";
import {
  formatUtcToKarachi,
  isAdminRole,
  isDoctorRole,
  isReceptionRole,
  mapBedsResponse,
  mapOverviewResponse,
  staffApi,
  StaffApiError,
  type StaffAppointment,
  type StaffSession,
  type StaffStayMovement,
  todayKarachiDate
} from "../../lib/staff-client.ts";
import { BranchBedsPanel, HospitalOverviewPanel, type ReportState } from "./hospital-reporting/panels.tsx";
import styles from "./workspace.module.css";

type DoctorTab = "appointments" | "queue" | "consultation";
type HospitalTab = "overview" | "opd" | "ipd";

function newCode(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export function Workspace({ kind }: { kind: "doctor" | "hospital" }) {
  const [session, setSession] = useState<StaffSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [loginInput, setLoginInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [doctorTab, setDoctorTab] = useState<DoctorTab>("appointments");
  const [hospitalTab, setHospitalTab] = useState<HospitalTab>("overview");

  const [selectedDate, setSelectedDate] = useState<string>(todayKarachiDate);
  const [branchInput, setBranchInput] = useState<string>("");

  const [appointments, setAppointments] = useState<StaffAppointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Doctor consultation state
  const [activeRef, setActiveRef] = useState<string>("");
  const [complaint, setComplaint] = useState<string>("");
  const [activeVisitCode, setActiveVisitCode] = useState<string>("");
  const [plan, setPlan] = useState<string>("");

  // Hospital overview & IPD state
  const [overviewState, setOverviewState] = useState<ReportState<HospitalOverview>>({ status: "loading" });
  const [bedsState, setBedsState] = useState<ReportState<BedCapacity>>({ status: "loading" });
  const [stays, setStays] = useState<StaffStayMovement[]>([]);
  const [stayPatientFilter, setStayPatientFilter] = useState("");
  const [ipdStatusNotice, setIpdStatusNotice] = useState("");

  // P1 IPD forms
  const [admitForm, setAdmitForm] = useState({
    stayReference: "",
    patientCode: "",
    wardCode: "",
    bedNumber: "",
    doctorCode: "",
    time: ""
  });
  const [transferForm, setTransferForm] = useState({
    stayReference: "",
    wardCode: "",
    bedNumber: "",
    doctorCode: "",
    time: ""
  });
  const [dischargeForm, setDischargeForm] = useState({
    stayReference: "",
    doctorCode: "",
    time: ""
  });

  const activeBranch = useMemo(() => {
    if (session?.branchCode) return session.branchCode;
    return branchInput.trim();
  }, [session?.branchCode, branchInput]);

  const roleMatchesWorkspace = useMemo(() => {
    if (!session) return false;
    if (kind === "doctor") return isDoctorRole(session.role);
    return isAdminRole(session.role) || isReceptionRole(session.role);
  }, [kind, session]);

  const loadAppointments = useCallback(
    async (currentSession: StaffSession, date: string, branch: string) => {
      setAppointmentsLoading(true);
      try {
        const res = await staffApi.getAppointments({
          date,
          branch: isDoctorRole(currentSession.role) ? undefined : branch || undefined
        });
        setAppointments(res.appointments ?? []);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Unable to load appointments.");
        setAppointments([]);
      } finally {
        setAppointmentsLoading(false);
      }
    },
    []
  );

  const loadHospitalOverview = useCallback(async (date: string) => {
    setOverviewState({ status: "loading" });
    try {
      const raw = await staffApi.getHospitalOverview(date);
      setOverviewState({
        status: "ready",
        scopeKey: date,
        data: mapOverviewResponse(raw)
      });
    } catch {
      setOverviewState({ status: "unavailable" });
    }
  }, []);

  const loadIpdBranchData = useCallback(async (branch: string, patientFilter: string) => {
    if (!branch) {
      setBedsState({ status: "unavailable" });
      setStays([]);
      setIpdStatusNotice("Enter or select an assigned branch code to load ward beds and stays.");
      return;
    }
    setBedsState({ status: "loading" });
    setIpdStatusNotice("");
    try {
      const bedsRes = await staffApi.getBranchBeds(branch);
      setBedsState({
        status: "ready",
        scopeKey: branch,
        data: mapBedsResponse(bedsRes.beds ?? [])
      });
    } catch (caught) {
      setBedsState({ status: "unavailable" });
      setIpdStatusNotice(
        caught instanceof StaffApiError && (caught.status === 404 || caught.status === 403)
          ? caught.message
          : "Ward and bed availability endpoint is currently unavailable."
      );
    }

    try {
      const staysRes = await staffApi.getBranchStays(branch, patientFilter.trim() || undefined);
      setStays(staysRes.movements ?? []);
    } catch {
      setStays([]);
    }
  }, []);

  const refreshWorkspace = useCallback(
    async (currentSession: StaffSession) => {
      setError("");
      if (kind === "doctor" && isDoctorRole(currentSession.role)) {
        await loadAppointments(currentSession, selectedDate, "");
        return;
      }
      if (kind === "hospital") {
        const branch = currentSession.branchCode || branchInput.trim();
        if (isAdminRole(currentSession.role)) {
          await Promise.all([
            loadHospitalOverview(selectedDate),
            loadAppointments(currentSession, selectedDate, branch)
          ]);
        } else if (isReceptionRole(currentSession.role)) {
          await loadAppointments(currentSession, selectedDate, branch);
        }
        if (hospitalTab === "ipd") {
          await loadIpdBranchData(branch, stayPatientFilter);
        }
      }
    },
    [
      branchInput,
      hospitalTab,
      kind,
      loadAppointments,
      loadHospitalOverview,
      loadIpdBranchData,
      selectedDate,
      stayPatientFilter
    ]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await staffApi.getSession();
        if (!active) return;
        setSession(current);
        if (current.branchCode) setBranchInput(current.branchCode);
        if (isReceptionRole(current.role)) setHospitalTab("opd");
        else if (isAdminRole(current.role)) setHospitalTab("overview");
      } catch {
        if (active) setSession(null);
      } finally {
        if (active) setSessionLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (session && roleMatchesWorkspace) {
      void refreshWorkspace(session);
    }
  }, [session, roleMatchesWorkspace, selectedDate, hospitalTab, refreshWorkspace]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setAuthBusy(true);
    setError("");
    setNotice("");
    try {
      const nextSession = await staffApi.login(loginInput, passwordInput);
      setSession(nextSession);
      setPasswordInput("");
      if (nextSession.branchCode) setBranchInput(nextSession.branchCode);
      if (isReceptionRole(nextSession.role)) setHospitalTab("opd");
      else if (isAdminRole(nextSession.role)) setHospitalTab("overview");
      setNotice("Signed in.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    setAuthBusy(true);
    setError("");
    setNotice("");
    try {
      await staffApi.logout();
    } finally {
      setSession(null);
      setAppointments([]);
      setActiveRef("");
      setActiveVisitCode("");
      setComplaint("");
      setPlan("");
      setAuthBusy(false);
    }
  }

  async function handleCheckIn(reference: string) {
    if (!session) return;
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.checkIn(reference);
      setNotice(`Checked in ${res.reference}.`);
      await loadAppointments(session, selectedDate, activeBranch);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Check-in failed.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleStartConsultation(event: FormEvent) {
    event.preventDefault();
    if (!session || !activeRef) return;
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const visitCode = newCode("VIS");
      const res = await staffApi.startConsultation({
        visitCode,
        reference: activeRef,
        complaint: complaint.trim()
      });
      setActiveVisitCode(res.visitCode);
      setNotice(`Consultation ${res.visitCode} started for ${res.reference}.`);
      await loadAppointments(session, selectedDate, "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start consultation.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleCompleteConsultation(event: FormEvent) {
    event.preventDefault();
    if (!session || !activeVisitCode) return;
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.completeConsultation(activeVisitCode, plan.trim());
      setNotice(`Consultation ${res.visitCode} completed (${res.outcome}, ${res.releaseState}).`);
      setActiveVisitCode("");
      setActiveRef("");
      setComplaint("");
      setPlan("");
      setDoctorTab("appointments");
      await loadAppointments(session, selectedDate, "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not complete consultation.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleAdmit(event: FormEvent) {
    event.preventDefault();
    if (!session || !activeBranch) return;
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.admitPatient({
        stayReference: admitForm.stayReference.trim() || newCode("STAY"),
        patientCode: admitForm.patientCode.trim(),
        branchCode: activeBranch,
        movementCode: newCode("MV"),
        wardCode: admitForm.wardCode.trim(),
        bedNumber: admitForm.bedNumber.trim(),
        doctorCode: admitForm.doctorCode.trim(),
        time: admitForm.time.trim()
      });
      setNotice(`Admitted stay ${res.stayReference}.`);
      setAdmitForm({ stayReference: "", patientCode: "", wardCode: "", bedNumber: "", doctorCode: "", time: "" });
      await loadIpdBranchData(activeBranch, stayPatientFilter);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Admission failed.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleTransfer(event: FormEvent) {
    event.preventDefault();
    if (!session || !activeBranch) return;
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.transferPatient(transferForm.stayReference.trim(), {
        movementCode: newCode("MV"),
        wardCode: transferForm.wardCode.trim(),
        bedNumber: transferForm.bedNumber.trim(),
        doctorCode: transferForm.doctorCode.trim(),
        time: transferForm.time.trim()
      });
      setNotice(`Transferred stay ${res.stayReference}.`);
      setTransferForm({ stayReference: "", wardCode: "", bedNumber: "", doctorCode: "", time: "" });
      await loadIpdBranchData(activeBranch, stayPatientFilter);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Transfer failed.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleDischarge(event: FormEvent) {
    event.preventDefault();
    if (!session || !activeBranch) return;
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.dischargePatient(dischargeForm.stayReference.trim(), {
        doctorCode: dischargeForm.doctorCode.trim(),
        time: dischargeForm.time.trim()
      });
      setNotice(`Discharged stay ${res.stayReference}.`);
      setDischargeForm({ stayReference: "", doctorCode: "", time: "" });
      await loadIpdBranchData(activeBranch, stayPatientFilter);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Discharge failed.");
    } finally {
      setBusyAction(false);
    }
  }

  const checkedInQueue = useMemo(
    () => appointments.filter((a) => a.arrivalTime !== null && a.outcome === "CONFIRMED"),
    [appointments]
  );

  const hospitalNavItems = useMemo(() => {
    if (!session) return [];
    if (isAdminRole(session.role)) {
      return [
        { id: "overview" as const, label: "Hospital overview" },
        { id: "opd" as const, label: "OPD queue" },
        { id: "ipd" as const, label: "IPD & beds" }
      ];
    }
    return [
      { id: "opd" as const, label: "OPD queue & check-in" },
      { id: "ipd" as const, label: "IPD & beds" }
    ];
  }, [session]);

  return (
    <main className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.brandGroup}>
          <Link className={styles.brand} href="/">
            <span className={styles.brandMark}>+</span> SWCare
          </Link>
          <Link className={styles.backLink} href="/doctor-entry">
            ← Back
          </Link>
        </div>
        <span className={styles.scopeChip}>
          {kind === "doctor"
            ? "Doctor workspace"
            : session?.branchCode
              ? `Hospital · Branch ${session.branchCode}`
              : session?.hospitalCode
                ? `Hospital · ${session.hospitalCode}`
                : "Hospital workspace"}
        </span>
        <div className={styles.topActions}>
          <Link className={styles.quietLink} href="/patient">
            Patient view
          </Link>
          {session && (
            <button
              className={styles.quietBtn}
              type="button"
              disabled={authBusy}
              onClick={() => void handleLogout()}
            >
              Sign out
            </button>
          )}
        </div>
      </header>

      {sessionLoading ? (
        <section className={styles.loginCard} aria-busy="true">
          <p className={styles.muted} role="status">
            Checking staff session…
          </p>
        </section>
      ) : !session ? (
        <section className={styles.loginCard}>
          <p className={styles.eyebrow}>Authenticated staff access</p>
          <h1>{kind === "doctor" ? "Doctor sign-in" : "Hospital staff sign-in"}</h1>
          <p className={styles.muted}>
            {kind === "doctor"
              ? "Sign in with your clinician account to view your appointments, patient queue, and consultation workspace."
              : "Sign in with your hospital administrator or receptionist account."}
          </p>
          {error && (
            <p className={styles.alertError} role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className={styles.alertSuccess} role="status">
              {notice}
            </p>
          )}
          <form className={styles.formGrid} onSubmit={(e) => void handleLogin(e)}>
            <label className={styles.field}>
              Login
              <input
                required
                autoComplete="username"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                placeholder={kind === "doctor" ? "saad@example.test" : "admin.demo or desk.demo"}
              />
            </label>
            <label className={styles.field}>
              Password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
              />
            </label>
            <button className={styles.primaryBtn} type="submit" disabled={authBusy}>
              {authBusy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </section>
      ) : !roleMatchesWorkspace ? (
        <section className={styles.loginCard}>
          <p className={styles.eyebrow}>Scope mismatch</p>
          <h1>Wrong workspace for {session.role}</h1>
          <p className={styles.muted}>
            Your active session ({session.personCode}) is scoped to {session.role}. Open the matching workspace or sign
            out.
          </p>
          <div className={styles.controlsRow}>
            <Link
              className={styles.primaryBtn}
              href={isDoctorRole(session.role) ? "/workspace/doctor" : "/workspace/hospital"}
            >
              Go to {isDoctorRole(session.role) ? "Doctor workspace" : "Hospital workspace"}
            </Link>
            <button className={styles.quietBtn} type="button" onClick={() => void handleLogout()}>
              Sign out
            </button>
          </div>
        </section>
      ) : (
        <div className={styles.layout}>
          <aside className={styles.sidebar}>
            <p className={styles.eyebrow}>{session.role}</p>
            <h2>{session.personCode}</h2>
            {session.branchCode && <p className={styles.muted}>Branch: {session.branchCode}</p>}
            <nav className={styles.navList} aria-label="Workspace sections">
              {kind === "doctor" ? (
                <>
                  <button
                    type="button"
                    className={doctorTab === "appointments" ? styles.navBtnActive : styles.navBtn}
                    onClick={() => setDoctorTab("appointments")}
                  >
                    Today&apos;s appointments ({appointments.length})
                  </button>
                  <button
                    type="button"
                    className={doctorTab === "queue" ? styles.navBtnActive : styles.navBtn}
                    onClick={() => setDoctorTab("queue")}
                  >
                    Patient queue ({checkedInQueue.length})
                  </button>
                  <button
                    type="button"
                    className={doctorTab === "consultation" ? styles.navBtnActive : styles.navBtn}
                    onClick={() => setDoctorTab("consultation")}
                  >
                    Consultation workspace
                  </button>
                </>
              ) : (
                hospitalNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={hospitalTab === item.id ? styles.navBtnActive : styles.navBtn}
                    onClick={() => setHospitalTab(item.id)}
                  >
                    {item.label}
                  </button>
                ))
              )}
            </nav>
          </aside>

          <section className={styles.main}>
            <div className={styles.headingRow}>
              <div className={styles.headingBlock}>
                <p className={styles.eyebrow}>
                  {kind === "doctor" ? "Clinician operations" : "Hospital operations"} · Asia/Karachi
                </p>
                <h1>
                  {kind === "doctor"
                    ? doctorTab === "appointments"
                      ? "Today's appointments"
                      : doctorTab === "queue"
                        ? "Checked-in patient queue"
                        : "Consultation workspace"
                    : hospitalTab === "overview"
                      ? "Hospital operational overview"
                      : hospitalTab === "opd"
                        ? "OPD queue & check-in"
                        : "IPD & bed management"}
                </h1>
              </div>

              <div className={styles.controlsRow}>
                <label className={styles.field}>
                  Date (PKT)
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </label>
                {kind === "hospital" && !session.branchCode && (
                  <label className={styles.field}>
                    Branch code
                    <input
                      value={branchInput}
                      onChange={(e) => setBranchInput(e.target.value)}
                      placeholder="e.g. B01"
                    />
                  </label>
                )}
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  disabled={appointmentsLoading || busyAction}
                  onClick={() => void refreshWorkspace(session)}
                >
                  Refresh
                </button>
              </div>
            </div>

            {error && (
              <p className={styles.alertError} role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className={styles.alertSuccess} role="status">
                {notice}
              </p>
            )}

            {/* DOCTOR WORKSPACE */}
            {kind === "doctor" && doctorTab === "appointments" && (
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>Appointments for {selectedDate}</h2>
                </div>
                {appointmentsLoading ? (
                  <p className={styles.muted} role="status">
                    Loading appointments…
                  </p>
                ) : appointments.length === 0 ? (
                  <p className={styles.alertInfo} role="status">
                    No appointments scheduled for {selectedDate}.
                  </p>
                ) : (
                  <ul className={styles.list}>
                    {appointments.map((appt) => (
                      <li className={styles.listItem} key={appt.reference}>
                        <div className={styles.itemMeta}>
                          <strong>
                            {appt.reference} · Patient {appt.patientCode}
                          </strong>
                          <span>
                            {formatUtcToKarachi(appt.startsAt)} · {appt.mode}
                          </span>
                          <div className={styles.badgeRow}>
                            <span
                              className={
                                appt.outcome === "COMPLETED"
                                  ? styles.badgeDone
                                  : appt.arrivalTime
                                    ? styles.badgeReady
                                    : styles.badge
                              }
                            >
                              {appt.outcome}
                            </span>
                            {appt.arrivalTime && (
                              <span className={styles.badgeReady}>
                                Arrived {formatUtcToKarachi(appt.arrivalTime)}
                              </span>
                            )}
                          </div>
                        </div>
                        {appt.outcome === "CONFIRMED" && (
                          <button
                            type="button"
                            className={styles.primaryBtn}
                            onClick={() => {
                              setActiveRef(appt.reference);
                              setActiveVisitCode("");
                              setDoctorTab("consultation");
                            }}
                          >
                            Start consultation
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {kind === "doctor" && doctorTab === "queue" && (
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>Checked-in patient queue</h2>
                </div>
                {appointmentsLoading ? (
                  <p className={styles.muted} role="status">
                    Loading patient queue…
                  </p>
                ) : checkedInQueue.length === 0 ? (
                  <p className={styles.alertInfo} role="status">
                    No checked-in patients waiting for {selectedDate}.
                  </p>
                ) : (
                  <ul className={styles.list}>
                    {checkedInQueue.map((appt) => (
                      <li className={styles.listItem} key={appt.reference}>
                        <div className={styles.itemMeta}>
                          <strong>
                            Patient {appt.patientCode} · Ref {appt.reference}
                          </strong>
                          <span>
                            Scheduled {formatUtcToKarachi(appt.startsAt)} · Arrived{" "}
                            {formatUtcToKarachi(appt.arrivalTime)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={styles.primaryBtn}
                          onClick={() => {
                            setActiveRef(appt.reference);
                            setActiveVisitCode("");
                            setDoctorTab("consultation");
                          }}
                        >
                          Open consultation
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {kind === "doctor" && doctorTab === "consultation" && (
              <section className={styles.card}>
                <h2>Consultation workspace</h2>
                {!activeVisitCode ? (
                  <form className={styles.formGrid} onSubmit={(e) => void handleStartConsultation(e)}>
                    <label className={styles.field}>
                      Booking reference
                      <input
                        required
                        value={activeRef}
                        onChange={(e) => setActiveRef(e.target.value)}
                        placeholder="Select an appointment or enter reference"
                      />
                    </label>
                    <label className={styles.field}>
                      Presenting complaint
                      <textarea
                        required
                        value={complaint}
                        onChange={(e) => setComplaint(e.target.value)}
                        placeholder="Enter clinical presenting complaint"
                      />
                    </label>
                    <div className={styles.controlsRow}>
                      <button className={styles.primaryBtn} type="submit" disabled={busyAction || !activeRef.trim()}>
                        {busyAction ? "Starting…" : "Start consultation"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form className={styles.formGrid} onSubmit={(e) => void handleCompleteConsultation(e)}>
                    <p className={styles.alertInfo}>
                      Active visit <strong>{activeVisitCode}</strong> for booking <strong>{activeRef}</strong>.
                    </p>
                    <label className={styles.field}>
                      Assessment &amp; care plan
                      <textarea
                        required
                        value={plan}
                        onChange={(e) => setPlan(e.target.value)}
                        placeholder="Enter finalized clinical plan (saved as PRIVATE until explicit release)"
                      />
                    </label>
                    <div className={styles.controlsRow}>
                      <button className={styles.primaryBtn} type="submit" disabled={busyAction || !plan.trim()}>
                        {busyAction ? "Completing…" : "Complete consultation"}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* HOSPITAL WORKSPACE */}
            {kind === "hospital" && hospitalTab === "overview" && isAdminRole(session.role) && (
              <HospitalOverviewPanel
                hospitalLabel={session.hospitalCode ?? "Hospital"}
                day={selectedDate}
                scopeKey={selectedDate}
                state={overviewState}
              />
            )}

            {kind === "hospital" && hospitalTab === "opd" && (
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2>
                    OPD queue {activeBranch ? `· Branch ${activeBranch}` : ""} ({selectedDate})
                  </h2>
                </div>
                {appointmentsLoading ? (
                  <p className={styles.muted} role="status">
                    Loading OPD queue…
                  </p>
                ) : appointments.length === 0 ? (
                  <p className={styles.alertInfo} role="status">
                    No OPD appointments found for {selectedDate}.
                  </p>
                ) : (
                  <ul className={styles.list}>
                    {appointments.map((appt) => (
                      <li className={styles.listItem} key={appt.reference}>
                        <div className={styles.itemMeta}>
                          <strong>
                            {appt.reference} · Patient {appt.patientCode}
                          </strong>
                          <span>
                            Doctor {appt.doctorCode} · {formatUtcToKarachi(appt.startsAt)} · {appt.mode}
                          </span>
                          <div className={styles.badgeRow}>
                            <span className={appt.arrivalTime ? styles.badgeReady : styles.badge}>{appt.outcome}</span>
                            {appt.arrivalTime && (
                              <span className={styles.badgeReady}>
                                Checked in {formatUtcToKarachi(appt.arrivalTime)}
                              </span>
                            )}
                          </div>
                        </div>
                        {isReceptionRole(session.role) &&
                          appt.outcome === "CONFIRMED" &&
                          appt.mode === "IN_PERSON" &&
                          !appt.arrivalTime && (
                            <button
                              type="button"
                              className={styles.primaryBtn}
                              disabled={busyAction}
                              onClick={() => void handleCheckIn(appt.reference)}
                            >
                              Check in
                            </button>
                          )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {kind === "hospital" && hospitalTab === "ipd" && (
              <>
                {ipdStatusNotice && (
                  <p className={styles.alertInfo} role="status">
                    {ipdStatusNotice}
                  </p>
                )}

                <BranchBedsPanel
                  branchLabel={activeBranch ? `Branch ${activeBranch}` : "No branch selected"}
                  scopeKey={activeBranch}
                  state={bedsState}
                />

                <section className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2>Stay history</h2>
                    <div className={styles.controlsRow}>
                      <label className={styles.field}>
                        Patient code (optional)
                        <input
                          value={stayPatientFilter}
                          onChange={(e) => setStayPatientFilter(e.target.value)}
                          placeholder="e.g. P01"
                        />
                      </label>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => void loadIpdBranchData(activeBranch, stayPatientFilter)}
                      >
                        Load stays
                      </button>
                    </div>
                  </div>
                  {stays.length === 0 ? (
                    <p className={styles.alertInfo} role="status">
                      No stay movements returned for this branch/filter.
                    </p>
                  ) : (
                    <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>Stay</th>
                            <th>Patient</th>
                            <th>Ward / Bed</th>
                            <th>Entered</th>
                            <th>Exited</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stays.map((m, idx) => (
                            <tr key={`${m.movementCode ?? idx}`}>
                              <td>{String(m.stayReference ?? m.STAY_REFERENCE ?? "—")}</td>
                              <td>{String(m.patientCode ?? m.PATIENT_CODE ?? "—")}</td>
                              <td>
                                {String(m.wardCode ?? m.WARD_CODE ?? "—")} / {String(m.bedNumber ?? m.BED_NUMBER ?? "—")}
                              </td>
                              <td>{formatUtcToKarachi(String(m.enteredAt ?? m.ENTERED_AT ?? ""))}</td>
                              <td>{formatUtcToKarachi(String(m.exitedAt ?? m.EXITED_AT ?? ""))}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <div className={styles.twoCol}>
                  <section className={styles.card}>
                    <h2>Admit patient</h2>
                    <form className={styles.formGrid} onSubmit={(e) => void handleAdmit(e)}>
                      <label className={styles.field}>
                        Patient code
                        <input
                          required
                          value={admitForm.patientCode}
                          onChange={(e) => setAdmitForm((f) => ({ ...f, patientCode: e.target.value }))}
                          placeholder="P01"
                        />
                      </label>
                      <label className={styles.field}>
                        Ward code
                        <input
                          required
                          value={admitForm.wardCode}
                          onChange={(e) => setAdmitForm((f) => ({ ...f, wardCode: e.target.value }))}
                          placeholder="W1"
                        />
                      </label>
                      <label className={styles.field}>
                        Bed number
                        <input
                          required
                          value={admitForm.bedNumber}
                          onChange={(e) => setAdmitForm((f) => ({ ...f, bedNumber: e.target.value }))}
                          placeholder="04"
                        />
                      </label>
                      <label className={styles.field}>
                        Responsible doctor code
                        <input
                          required
                          value={admitForm.doctorCode}
                          onChange={(e) => setAdmitForm((f) => ({ ...f, doctorCode: e.target.value }))}
                          placeholder="D01"
                        />
                      </label>
                      <label className={styles.field}>
                        UTC time (YYYY-MM-DD HH:MM:SS)
                        <input
                          required
                          value={admitForm.time}
                          onChange={(e) => setAdmitForm((f) => ({ ...f, time: e.target.value }))}
                          placeholder="2026-12-14 16:00:00"
                        />
                      </label>
                      <button className={styles.primaryBtn} type="submit" disabled={busyAction || !activeBranch}>
                        Admit patient
                      </button>
                    </form>
                  </section>

                  <section className={styles.card}>
                    <h2>Transfer or discharge</h2>
                    <form className={styles.formGrid} onSubmit={(e) => void handleTransfer(e)}>
                      <label className={styles.field}>
                        Stay reference
                        <input
                          required
                          value={transferForm.stayReference}
                          onChange={(e) => setTransferForm((f) => ({ ...f, stayReference: e.target.value }))}
                          placeholder="STAY1"
                        />
                      </label>
                      <label className={styles.field}>
                        Destination ward
                        <input
                          required
                          value={transferForm.wardCode}
                          onChange={(e) => setTransferForm((f) => ({ ...f, wardCode: e.target.value }))}
                          placeholder="ICU1"
                        />
                      </label>
                      <label className={styles.field}>
                        Destination bed
                        <input
                          required
                          value={transferForm.bedNumber}
                          onChange={(e) => setTransferForm((f) => ({ ...f, bedNumber: e.target.value }))}
                          placeholder="02"
                        />
                      </label>
                      <label className={styles.field}>
                        Doctor code
                        <input
                          required
                          value={transferForm.doctorCode}
                          onChange={(e) => setTransferForm((f) => ({ ...f, doctorCode: e.target.value }))}
                          placeholder="D01"
                        />
                      </label>
                      <label className={styles.field}>
                        UTC time (YYYY-MM-DD HH:MM:SS)
                        <input
                          required
                          value={transferForm.time}
                          onChange={(e) => setTransferForm((f) => ({ ...f, time: e.target.value }))}
                          placeholder="2026-12-14 17:00:00"
                        />
                      </label>
                      <button className={styles.secondaryBtn} type="submit" disabled={busyAction || !activeBranch}>
                        Transfer bed
                      </button>
                    </form>

                    <hr />

                    <form className={styles.formGrid} onSubmit={(e) => void handleDischarge(e)}>
                      <label className={styles.field}>
                        Stay reference
                        <input
                          required
                          value={dischargeForm.stayReference}
                          onChange={(e) => setDischargeForm((f) => ({ ...f, stayReference: e.target.value }))}
                          placeholder="STAY1"
                        />
                      </label>
                      <label className={styles.field}>
                        Discharge doctor code
                        <input
                          required
                          value={dischargeForm.doctorCode}
                          onChange={(e) => setDischargeForm((f) => ({ ...f, doctorCode: e.target.value }))}
                          placeholder="D01"
                        />
                      </label>
                      <label className={styles.field}>
                        UTC time (YYYY-MM-DD HH:MM:SS)
                        <input
                          required
                          value={dischargeForm.time}
                          onChange={(e) => setDischargeForm((f) => ({ ...f, time: e.target.value }))}
                          placeholder="2026-12-14 18:00:00"
                        />
                      </label>
                      <button className={styles.quietBtn} type="submit" disabled={busyAction || !activeBranch}>
                        Discharge stay
                      </button>
                    </form>
                  </section>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
