"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { profileThemes } from "@/lib/provider-profile";
import type { ProfileDraft, ProviderKind, ProviderProfile } from "@/lib/provider-profile";
import styles from "../provider-ui.module.css";

type DeskState = { role: ProviderKind | "admin" | null; profiles: ProviderProfile[] };
type DeskResponse = Partial<DeskState> & {
  selectedId?: string;
  mode?: "openai" | "local";
  draft?: ProfileDraft;
  error?: string;
};

async function deskRequest(body?: object): Promise<DeskResponse> {
  const response = await fetch("/api/provider-desk", body && {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const result: DeskResponse = await response.json();
  if (!response.ok) throw new Error(result.error ?? "The provider desk could not complete the request.");
  return result;
}

export function ProviderDesk() {
  const [desk, setDesk] = useState<DeskState | null>(null);
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [registering, setRegistering] = useState(false);
  const [kind, setKind] = useState<ProviderKind>("doctor");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    deskRequest().then(result => {
      if (!active) return;
      setDesk({ role: result.role ?? null, profiles: result.profiles ?? [] });
      setProfile(result.profiles?.[0] ?? null);
    }).catch(() => {
      if (!active) return;
      setDesk({ role: null, profiles: [] });
      setError("The provider desk could not load. Refresh or try logging in.");
    });
    return () => { active = false; };
  }, []);

  async function run(body: object, notice = "") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await deskRequest(body);
      if (result.profiles) {
        const profiles = result.profiles;
        setDesk({ role: result.role ?? null, profiles });
        setProfile(profiles.find(item => item.id === (result.selectedId ?? profile?.id)) ?? profiles[0] ?? null);
      }
      if (result.draft) {
        const draft = result.draft;
        setProfile(current => current && ({
          ...current,
          name: draft.name || current.name,
          area: draft.area || current.area,
          specialty: draft.specialty || current.specialty,
          description: draft.description || current.description
        }));
        setMessage(result.mode === "openai" ? "OpenAI draft ready. Review, edit, and save it." : "Local draft ready. Review, edit, and save it.");
      } else {
        if ("action" in body && body.action === "logout") setNotes("");
        setMessage(notice);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run({ action: registering ? "register" : "login", email: form.get("email"), password: form.get("password"), kind });
  }

  function update<K extends keyof ProviderProfile>(field: K, value: ProviderProfile[K]) {
    setProfile(current => current && ({ ...current, [field]: value }));
  }

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 768 * 1024) {
      setError("Choose a JPEG, PNG or WebP photo up to 768 KB.");
      event.target.value = "";
      return;
    }
    const profileId = profile?.id;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const photo = reader.result;
      setProfile(current => current?.id === profileId && current ? { ...current, photo } : current);
      setError("");
    };
    reader.onerror = () => setError("That image could not be read. Choose another file.");
    reader.readAsDataURL(file);
  }

  const notices = <>{error && <p role="alert" className={styles.error}>{error}</p>}{message && <p role="status">{message}</p>}</>;
  if (!desk) return <p role="status">Loading provider desk…</p>;
  if (!desk.role) {
    return (
      <section className={styles.card}>
        <h2>{registering ? "Provider registration" : "Provider login"}</h2>
        <form className={styles.form} onSubmit={login}>
          <fieldset className={styles.form} disabled={busy}>
            {registering && <label>Account type<select value={kind} onChange={event => setKind(event.target.value as ProviderKind)}>
              <option value="doctor">Independent doctor</option><option value="hospital">Hospital</option>
            </select></label>}
            <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label>Password<input key={String(registering)} name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={12} maxLength={128} required /></label>
            <button type="submit">{registering ? "Create account" : "Log in"}</button>
          </fieldset>
        </form>
        {notices}
        <button className={styles.secondary} disabled={busy} onClick={() => { setRegistering(!registering); setError(""); }}>
          {registering ? "Back to login" : "Register as a doctor or hospital"}
        </button>
      </section>
    );
  }

  return (
    <>
      <div className={styles.row}>
        <h2>{desk.role === "admin" ? "Founder admin" : desk.role === "hospital" ? "Hospital dashboard" : "Doctor dashboard"}</h2>
        <button className={styles.secondary} disabled={busy} onClick={() => void run({ action: "logout" })}>Log out</button>
      </div>
      {desk.role === "admin" && (
        <section className={styles.card}>
          <label>Profile to edit<select value={profile?.id ?? ""} disabled={busy || !desk.profiles.length} onChange={event => {
            setProfile(desk.profiles.find(item => item.id === event.target.value) ?? null);
            setNotes("");
            setMessage("");
            setError("");
          }}>
            {!desk.profiles.length && <option value="">No profiles yet</option>}
            {desk.profiles.map(item => <option key={item.id} value={item.id}>{item.name || "Untitled"} · {item.kind}</option>)}
          </select></label>
          <div className={styles.actions}>
            <button className={styles.secondary} disabled={busy} onClick={() => { setNotes(""); void run({ action: "create", kind: "doctor" }); }}>New doctor profile</button>
            <button className={styles.secondary} disabled={busy} onClick={() => { setNotes(""); void run({ action: "create", kind: "hospital" }); }}>New hospital profile</button>
          </div>
        </section>
      )}
      {profile && (
        <div className={styles.editor}>
          <section className={styles.card}>
            <h3>Draft from your notes</h3>
            <div className={styles.form}>
              <label>Fictional business details<textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={2000} rows={5} disabled={busy}
                aria-describedby="profile-notes-help" placeholder="Name: Example Clinic&#10;Area: Johar Town&#10;Services: General practice&#10;About: A clinic with afternoon appointments." /></label>
              <p className={styles.muted} id="profile-notes-help">Use fictional business details. When configured, MediCore sends these notes to OpenAI to draft the listing.</p>
              <button disabled={busy || !notes.trim()} onClick={() => void run({ action: "draft", notes, kind: profile.kind })}>
                {busy ? "Working…" : "Generate draft"}
              </button>
            </div>
          </section>
          <section className={styles.card}>
            <h3>Edit {profile.kind} profile</h3>
            {profile.published && <p><a href={`/providers/${profile.id}`}>View published version</a>. Saved edits appear after publishing.</p>}
            <fieldset className={styles.form} disabled={busy}>
              <label>Public name<input value={profile.name} maxLength={100} onChange={event => update("name", event.target.value)} /></label>
              <label>Area<input value={profile.area} maxLength={80} onChange={event => update("area", event.target.value)} /></label>
              <label>{profile.kind === "doctor" ? "Specialty" : "Services"}<input value={profile.specialty} maxLength={100} onChange={event => update("specialty", event.target.value)} /></label>
              <label>About<textarea value={profile.description} maxLength={1200} rows={5} onChange={event => update("description", event.target.value)} /></label>
              <label>Theme<select value={profile.theme} onChange={event => update("theme", event.target.value as ProviderProfile["theme"])}>
                {profileThemes.map(theme => <option key={theme}>{theme}</option>)}
              </select></label>
              <label>Photo (JPEG, PNG or WebP up to 768 KB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void uploadPhoto(event)} /></label>
              {profile.photo && <div className={styles.actions}>
                <img className={styles.photo} src={profile.photo} width="64" height="64" alt="Profile photo preview" />
                <button className={styles.secondary} onClick={() => update("photo", "")}>Remove photo</button>
              </div>}
              <div className={styles.actions}>
                <button className={styles.secondary} onClick={() => void run({ action: "save", id: profile.id, profile }, "Draft saved.")}>Save draft</button>
                {desk.role === "admin" && <button onClick={() => void run({ action: "publish", id: profile.id, profile }, "Profile published.")}>Publish profile</button>}
              </div>
            </fieldset>
          </section>
        </div>
      )}
      {notices}
    </>
  );
}
