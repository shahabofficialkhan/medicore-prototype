import { existsSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { mkdirSync } from "node:fs";

const databasePath = resolve(process.env.MEDICORE_DATABASE_PATH ?? "data/medicore-demo.sqlite");
if (process.argv.includes("--reset")) {
  for (const suffix of ["", "-wal", "-shm"]) if (existsSync(databasePath + suffix)) rmSync(databasePath + suffix, { force: true });
}
mkdirSync(dirname(databasePath), { recursive: true });
process.env.MEDICORE_DATABASE_PATH = databasePath;

const [{ BookingStore }, { PatientStore }, { WorkspaceStore }] = await Promise.all([
  import("../lib/booking-store.ts"), import("../lib/patient-store.ts"), import("../lib/workspace-store.ts")
]);
const bookings = new BookingStore(databasePath);
const patients = new PatientStore(databasePath);
const workspace = new WorkspaceStore(databasePath);
try {
  const patient = await patients.register({ name: "Ayesha Demo", email: "patient.demo@example.test", contact: "03000000000", dateOfBirth: "1990-01-01", sex: "female", password: "SWCare-Demo-Patient-2026!" })
    ?? await patients.authenticate("patient.demo@example.test", "SWCare-Demo-Patient-2026!");
  if (!patient) throw new Error("The fictional demo patient account could not be initialized.");
  if (!patient.contact) throw new Error("The fictional demo patient has no contact phone.");
  const campusSlots = bookings.listSlots({ area: "johar-town", doctorName: "Saad" });
  const slot = campusSlots[0];
  if (!slot) throw new Error("No open Demo Community Hospital appointment was available to seed.");
  const saved = bookings.book({ slotId: slot.slotId, patientId: patient.id, requestId: "swcare-demo-campus-booking-v1", guest: { name: patient.name, contact: patient.contact }, attendee: { type: "myself", fullName: patient.name } });
  if (saved.kind !== "confirmed") throw new Error("The fictional hospital booking could not be seeded.");
  console.log(`Seeded local demo data in ${databasePath}`);
  console.log(`Patient login: patient.demo@example.test / SWCare-Demo-Patient-2026!`);
  console.log(`Sample hospital appointment reference: ${saved.booking.reference}`);
  console.log("Hospital admin, reception, finance and independent doctor roles are selected in their demo workspaces.");
} finally {
  workspace.close(); patients.close(); bookings.close();
}
