# SWCare local prototype

SWCare is the current product name. MediCore is the historical repository name. This is a local prototype built with Next.js 16.4.6, TypeScript, React 19, Node.js 24+, and SQLite. All people, providers, clinics, bookings, schedules, accounts, and financial entries are fictional.

## Project status

See the [current state](docs/CURRENT_STATE.md) for verified behavior and known gaps. The [requirements](docs/PROTOTYPE_REQUIREMENTS.md) separate the working outpatient demo from approved inpatient work and open decisions. The [DBMS team plan](docs/DBMS_TEAM_PLAN.md) covers the planned MySQL semester backend. Run the prototype with SQLite.

## Local setup

```bash
npm ci
npm run demo:reset
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The reset script deletes only the selected local SQLite file and its WAL files, recreates the schema/schedule, and seeds a fictional patient account and one hospital appointment. The default database is `data/medicore-demo.sqlite`; override it with `MEDICORE_DATABASE_PATH=/absolute/path/to/demo.sqlite`.

To add the sample account and hospital visit without deleting existing data:

```bash
npm run demo:seed
```

The fictional patient login is `patient.demo@example.test` with password `SWCare-Demo-Patient-2026!`. Use fictional information only. This password and the role selector exist only for local demonstration; do not expose them as production credentials.

Production build and start:

```bash
npm run build
npm start -- -p 3300
```

Set `MEDICORE_DATABASE_PATH` consistently for seeding and server startup. Never point this prototype at real patient data or a live database.

## Walkthroughs

### Patient booking

1. Choose **Patient** on the entry page.
2. Browse **Doctors** or **Hospitals**, or enter a scheduling request in the chat box.
3. For the campus journey, open Demo Community Hospital → Dr. Saad Example → **View profile**. Choose a date with an open time, select a time and press **Continue**. Check the clinic on the review screen.
4. Select **Myself** or **Someone else**, enter the booker name and phone/email, review the doctor, clinic, time, attendee, and server-resolved fee, then choose **Confirm booking**.
5. The app returns to the booking home. Open **Appointments** for the receipt and reference. A signed-in account can review booking activity under **My profile**. Guests retain the receipt in the same browser session.

### Independent doctor

1. Choose **Doctor → Independent Doctor**. This starts the simulated doctor session.
2. **Today / Appointments** shows saved Dr. Amina Example bookings from the same SQLite database.
3. Use **Check in**, then **Complete visit**. Completion updates the patient account activity and writes a local billing entry.
4. **Availability** supports a date/start/end/duration form and a text assistant preview. The preview uses the same overlap validation; **Publish availability** makes slots available to Patient search.
5. Profile registration and publishing drafts remain available at `/provider-desk` as the existing provider-onboarding flow.

### Hospital campus

1. Choose **Doctor → Hospital** to start as the Main campus administrator. Sign out in the workspace to select another fictional role such as reception or finance.
2. **Doctors** lets the hospital admin approve or request changes for the pending demo affiliation. Approval adds that doctor’s future fictional campus slots and public roster entry.
3. **Outpatient desk** shows bookings made at Demo Community Hospital. Reception can check a patient in, record the visit complete, or add and complete a walk-in.
4. **Reports / Assistant** read the same campus appointment and visit records. **Finance** separates sample patient billing, payroll, and consultant payouts. Entries are local records only; no money or notifications are sent.

## Routes and API

- `/` role entry; `/patient`; `/doctors`, `/doctors/[slug]`; `/hospitals`, `/hospitals/[slug]`.
- `/workspace/doctor` and `/workspace/hospital` are role-scoped demo workspaces.
- `GET /api/slots` reads currently open rows from SQLite. `POST /api/bookings` saves one appointment atomically, preserves same-request replay, stores attendee and fee snapshots, and binds signed-in account bookings to the HttpOnly patient session.
- `POST /api/intake` uses a deterministic local parser. Intake is simulated. Reservations are saved in SQLite. Optional server-side OpenAI drafting belongs to the separate provider profile flow.
- `GET/POST /api/patient` handles local account registration/sign-in, private booking activity, and sign-out.
- `GET/POST /api/workspace` requires an HttpOnly demo workspace session and enforces doctor/campus/role scope for workspace reads and writes.

The demo role selector intentionally grants fictional roles to let a reviewer exercise server-side scope checks. It is not production authentication or a credential-verification system. Provider verification, campus identity verification, live messaging, payment processing, live AI operations, deployment, and real records are outside this local prototype.

## Checks

```bash
npm test
npm run build
```

The suite includes booking integrity, intake, provider profile and workspace integration checks. It covers shared patient/doctor/hospital booking rows, patient ownership binding, attendee/fee receipt data, check-in and completion, hospital-scoped reporting, affiliation approval, walk-ins, availability overlap rejection, and role boundaries. Browser/device and multilingual usability checks still require separate manual rehearsal.

## Design and brand

The supplied UI/UX document includes MediCore screenshot mockups, but the workspace did not include a standalone logo asset. The prototype uses a temporary SWCare wordmark and teal/white styling. The doctor profile places a compact time picker beside the profile on desktop and stacks it on narrow screens.
