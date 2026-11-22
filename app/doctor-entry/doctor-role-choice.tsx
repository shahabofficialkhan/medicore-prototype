"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type Role = "doctor" | "hospital_admin";

export function DoctorRoleChoice({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function continueToWorkspace() {
    if (busy) return;
    setBusy(true);
    const response = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "demo_login", role })
    });
    if (response.ok) router.push(role === "doctor" ? "/workspace/doctor" : "/workspace/hospital");
    else setBusy(false);
  }

  return <button className="role-card" type="button" disabled={busy} onClick={() => void continueToWorkspace()}>{children}</button>;
}
