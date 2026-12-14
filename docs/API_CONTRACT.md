# SWCare local prototype API and shared-store contract

SWCare is the current product name; MediCore remains the repository and legacy demo name. All sample values are fictional. Node.js/SQLite uses one file selected by `MEDICORE_DATABASE_PATH` (default `data/medicore-demo.sqlite`). The booking store owns current slot availability and reservations. Provider and hospital operations query and update the same booking rows.

## Patient scheduling

| Route | Input | Success | Recoverable outcomes |
|---|---|---|---|
| `POST /api/intake` | `{ "message": "...", "areaPreference"?: "..." }` | `ready` with validated search filters, local/simulated by default | `clarify`, `handoff`, `manual_search`; opt-in OpenAI extraction falls back to Manual search for failures |
| `GET /api/slots?area=...` | SQLite: required area, optional date/time, doctor and specialty filters | `{ "slots": [...] }`, ordered by PKT time; includes the server fee snapshot for display | `400 INVALID_INPUT`; valid no-match request returns an empty array |
| `GET /api/slots?city=...&mode=IN_PERSON` | MySQL: optional recorded city, date, after-time, doctor name, recorded specialty, consultation mode, and practice/branch `locationId`; mode defaults to `IN_PERSON` | `{ "slots": [...] }` from current open MySQL slots; `consultationFeePKR` is `null` when the schema has no quoted fee; results cap at 100 and indicate truncation | `400 INVALID_INPUT`; `503 SLOT_SEARCH_UNAVAILABLE`; valid no-match request returns an empty array |
| `POST /api/bookings` | SQLite: slot, stable request ID, legacy patient ID, optional guest contact/attendee. MySQL: slot and stable request ID; requires a signed-in patient session | SQLite: `201` new save, `200` replay. MySQL: `200` saved booking or replay with scoped receipt | `400 INVALID_INPUT`; `401 UNAUTHORIZED`; `403 BOOKING_NOT_AUTHORIZED`; `409 SLOT_UNAVAILABLE` or `409 REQUEST_ID_CONFLICT`; `404 BOOKING_NOT_FOUND` for status-only miss; `503 BOOKING_UNAVAILABLE` |
| `GET/POST /api/patient` | HttpOnly patient session; POST register/login/logout | Private profile/activity or session creation | `401` invalid credentials; `400` invalid registration; MySQL mode returns `503` for unprovisioned registration |

## MySQL patient discovery

| Route | Filters | Returned data and boundaries |
|---|---|---|
| `GET /api/doctors` | `doctorId`, `doctorName`, `specialty`, `city`, `mode=ONLINE|IN_PERSON` | Current eligible doctors with future published slots, recorded specialties, supported consultation mode, practice/branch or online location, and approved hospital affiliation details. Online queries reject `city`; online results omit physical location fields. |
| `GET /api/hospitals` | `hospitalId`, `name`, `city` | Active hospital profiles, active branches, departments/units, and currently approved doctor affiliations with recorded specialties. |
| `GET /api/slots` | `city`, `date=YYYY-MM-DD`, `after=HH:MM`, `doctorName`, `specialty`, `mode=ONLINE|IN_PERSON`, `locationId` | Actual open future slots and their recorded doctor, specialty, practice/branch, affiliation, and UTC timestamps. `locationId` filters an actual practice or branch. Online search rejects city/location filters and returns no physical address. |

These read-only routes execute `app_patient_doctor_directory`, `app_patient_hospital_directory`, and `app_patient_open_slots` through the restricted patient pool. The patient role has procedure execution only; it has no direct table or view access. Search reflects current eligible records and may become stale immediately; `book_slot` remains the transactional availability authority. No contact details, clinical data, qualification claims, ratings, or fabricated fees are returned. The current isolated seed has recorded Lahore records and an online session; other cities return no results unless present in the database. MySQL filters never fall back to SQLite.

Booking request example:

```json
{
  "slotId": "slot-YYYYMMDD-saad-1100",
  "requestId": "request-demo-01",
  "patientId": "guest-browser-session-id",
  "guest": { "name": "Ayesha Demo", "contact": "03000000000" },
  "attendee": { "type": "someone_else", "fullName": "Family Demo" }
}
```

For signed-in patient requests, the server binds ownership to the HttpOnly account session and ignores a caller-supplied owner ID. Guest requests use a browser-session identifier stored with the pending attempt; the receipt details are held in that browser session. The same transaction reserves one slot and stores the reference, owner, attendee, confirmed fee, and booking source. Contact details never appear in the receipt response. Booking references alone do not provide an authenticated account’s booking history.

The booking response contains `status`, `reference`, `slotId`, `doctorName`, `specialty`, `clinicName`, `area`, `startsAt`, `attendeeName`, and `consultationFeePKR`. SQLite returns `startsAt` in PKT with `+05:00`; MySQL returns UTC ISO text, which the UI displays in Pakistan time. Historical booking rows are retained when provider workspace actions record visit outcomes. Replaying an existing request returns the existing reference and current visit status.

In explicit MySQL mode, patient search uses actual open slots across recorded cities and supported consultation modes. In-person searches can be filtered by actual city and practice/branch; online searches accept no geographic filter. It uses recorded doctor specialties and does not infer a neighborhood or quote a fee when none is stored. SQLite's `area` search is never used as a MySQL fallback. Booking binds both actor and patient to the authenticated patient session, passes no client-supplied fee, and retrieves the saved receipt only through that patient's authorized history. Reusing the same request ID and slot replays the saved receipt, including when a concurrent identical request reaches the slot-unavailable path after the first transaction commits. Cross-patient status-only lookup returns `404`.

## Provider and campus operations

| Route | Access | Purpose |
|---|---|---|
| `POST /api/workspace` `{action:"demo_login",role}` | Creates a fictional workspace session for one of `doctor`, `hospital_admin`, `reception`, `finance` | Local demo role selection only |
| `GET /api/workspace?section=today|appointments|calendar|availability|transactions|doctors|opd|staff|finance|reports|assistant` | HttpOnly workspace session; server checks role and filters records by doctor or campus | Dashboard, visit queue, affiliation, staffing, ledger, and scoped reporting |
| `POST /api/workspace` `{action:"check_in"|"complete",slotId}` | Doctor assigned to the visit, hospital administrator, or campus reception; the query must also match that doctor/campus | Records an allowed visit-state transition and activity event |
| `POST /api/workspace` `{action:"approve"|"request_changes",doctorName}` | Main-campus hospital administrator only | Updates the fictional affiliation; approval publishes campus schedule rows and roster visibility |
| `POST /api/workspace` `{action:"publish_slots",date,start,end,duration}` | Independent doctor only | Validates the range/overlap and publishes slots to the shared schedule |
| `POST /api/workspace` `{action:"add_walkin",patientLabel,department,doctorName}` | Main-campus reception or administrator | Creates a fictional outpatient walk-in without a reservation |

In SQLite mode, patient and workspace sessions are stored as token hashes in the local demo database. In MySQL mode, patient login compares the exact case-sensitive account login against a fixed-profile Argon2id proof returned only by the restricted patient procedure. The eight-hour HttpOnly, SameSite=Lax session stores only a SHA-256 token digest in the adapter-owned `APP_PATIENT_SESSION` table, outside the 43 logical business relations. Every session read rechecks active patient purpose; logout deletes the stored token, and disabled accounts no longer resolve. MySQL patient enrollment is intentionally unavailable until a scoped provisioning path exists. Patient booking activity is scoped to the signed-in patient and excludes clinical records. Workspace demo role selection remains SQLite-only and is not production authentication.

## Shared records and invariants

- `slots` contain the canonical provider, specialty, clinic, area, PKT start time, and schedule identity. The local rolling schedule uses fictional entries.
- `bookings` contain one row per reserved slot and a unique owner/request pair. `BEGIN IMMEDIATE` plus SQLite uniqueness protects competing saves.
- Booking rows retain the attendee and confirmed fee snapshot. The booker’s contact is private and excluded from provider list responses and receipts.
- `booking_status` starts as `confirmed`; authorized workspace operations record `checked_in` then `completed`. `visit_events` record the actor role/ID, action, and PKT timestamp.
- Patient profile activity, doctor visit queues, hospital OPD queues, visit reports, and patient billing rows read this same SQLite file.
- The demo hospital is `Demo Community Hospital` at the Main campus in Johar Town. Approved affiliations filter the public hospital roster; the pending fictional affiliation stays private until an admin approval action.
- Demo payroll/payout entries and locally recorded consultation billing are accounting examples only. No money moves and no messages are sent.

## Demo database

```bash
npm run demo:seed   # idempotent seed on the configured local file
npm run demo:reset  # reset only that configured local file, then seed it
```

Use a temporary `MEDICORE_DATABASE_PATH` to isolate verification. Never include SQLite files, `.env.local`, real patient details, or credentials in Git.
