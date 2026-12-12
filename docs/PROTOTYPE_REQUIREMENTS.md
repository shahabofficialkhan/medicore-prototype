# SWCare prototype and semester requirements

The [current state](CURRENT_STATE.md) records what runs on SQLite. The [MySQL team plan](DBMS_TEAM_PLAN.md) describes future semester work. Use fictional data for both.

## Reading the versions

The consolidated **Version 2.0** review draft dated 12 December 2026 incorporates **Version 2.1** section 6.1. Its version history and section 11.1 preserve the approved inpatient requirements as FR-38 through FR-42. The earlier draft's proposal numbers 26–37 have been retired. The FR and NFR identifiers below follow the consolidated catalogue.

V2.1 retains the original 25 requirements as the approved baseline. Outstanding baseline work includes multiple branches, separate staff logins, hospital-specific patient registration, explicit consultation mode and doctor-only completion. For an online appointment, completion does not require a reception check-in. Live video is outside scope.

The original prototype used FR-01 through FR-05 for booking checks. This page calls them Demo 1–5 to avoid confusing them with the semester IDs.

## Outpatient booking baseline

| Original check | Implemented behavior | How to verify |
| --- | --- | --- |
| Demo 1 · Search | Ask for an area and accept optional date, time, doctor or specialty. | Try “General physician near Johar Town tomorrow after 5 pm”, then omit the area and check for clarification. |
| Demo 2 · Intake | The simulated parser extracts scheduling preferences. Patients can browse Doctors and Hospitals without chat. | Try an ambiguous request and a clinical question. Check the clarification or handoff notice. The compact screen has no separate manual search form. |
| Demo 3 · Availability | SQLite supplies open fictional slots in PKT. | Check filters, earliest times, no matches and exclusion of past or booked times. Check the clinic before saving. A doctor name and area may match several practices. |
| Demo 4 · Receipt | A saved reservation identifies the attendee, fee, doctor, clinic, time and reference. | Book for another person. Refresh in the same tab and compare the receipt with the saved booking. |
| Demo 5 · Conflict | The database reserves a slot atomically. | Submit competing claims. Expect one save and one unavailable response. Repeat the successful request with the same owner and details to recover its reference. |

A booker arranges a visit. The patient receives care. A booking or shared contact detail alone gives no authority to read someone else's care history. Publicly sourced listings and published facility hours must stay separate from fictional slots. They establish neither current availability nor a hospital appointment.

## Semester scope beyond the demo

| Area | Present in the prototype | Remaining requirements or limits |
| --- | --- | --- |
| Patients · FR-01–12 | Registration, sign-in, guest booking, attendee choice, receipts and account activity | Reusable family profiles, verified guardian authority, change requests, care timelines and notifications extend beyond the demo. Adult delegation, guest identity and clinical scope depend on D1–D3. |
| Doctors · FR-13–25 | Provider profiles, local availability publishing, appointment lists and visit completion | Cross-site schedules, blocking, change history, professional alerts and full activity reporting remain incomplete. The draft reserves completion for the treating doctor. The demo also allows scoped hospital administration and reception to complete visits. |
| Hospitals · FR-26–37 | One fictional campus, affiliation review, roster, outpatient desk, walk-ins and reports | The role selector does not verify staff identity. The consolidated draft also covers departments and dated assignments. V2.1 treated those additions as proposals. |
| Reliability · NFR-01–06 | Selected ownership checks, durable SQLite bookings, replay and conflict handling | Full authorization, cross-site overlap protection, history after rescheduling and atomic bed movements still need verification against the future design. |

These gaps describe the review draft. Only the approved subset should drive implementation. The Phase 4 architecture and UI/UX handoff describe intended behavior. For example, selecting a hospital should constrain times to that practice, but the [current API](API_CONTRACT.md#scope-limits) cannot guarantee it.

## Basic inpatient care

**Approved but not built.** The inpatient department (IPD) tracks one stay across changes of bed. Completing an outpatient department (OPD) visit must never open an admission. Keep that visit in outpatient history. Only authorized hospital staff acting within their assigned branch can manage or read stays.

| ID | Required behavior | Acceptance check with fictional data |
| --- | --- | --- |
| FR-38 | Admit a patient into an available bed. Record a unique admission reference, patient, branch, responsible doctor, time and first assignment together. | An occupied bed rejects admission without creating a stay. A later readmission gets a new reference. |
| FR-39 | Maintain named wards by branch, each with type general or ICU and beds numbered within the ward. Show occupied and available beds. | The first assignment changes exactly one bed to occupied. A bed cannot have overlapping assignments. |
| FR-40 | Move to an available bed in the same branch under the same admission. Close the old assignment and open the new one atomically. Retain both beds, movement time and responsible doctor in the history. | A successful move releases the old bed. Reject cross-branch moves. An occupied destination leaves both beds and both patients’ histories unchanged. |
| FR-41 | Record the discharge time and responsible doctor, close the final assignment and free the bed in one operation. Preserve the stay. | Reject transfers after discharge. Neither discharge nor transfer can predate the current assignment. |
| FR-42 | Show the patient's stays and chronological bed history within the branch. Derive current inpatient and occupied bed totals from open assignments. Show available beds by ward and daily admission and discharge counts. | Each active stay has one current bed. Count admissions by reference. Transfers count as neither admissions nor discharges. |

**Future acceptance scenario.** Start with general beds 04 and 07 and ICU bed 02 free. Admit to 04 on Monday, move to ICU 02 that afternoon, return to 07 on Tuesday and discharge on Wednesday. Expect one stay, three ordered assignments, two transfers and one discharge. Occupancy stays at one until discharge, then all three beds are free. Repeat with ICU 02 already occupied by another patient. The first move must fail with the original patient still in 04, the other still in 02 and no new history entry for either.

This scope excludes surgery, bedside monitoring, inpatient billing, emergency operations, pharmacy and laboratory operations.

## Proposals and decisions

- **Proposed** items are adult delegation (FR-05), health profiles (FR-11), clinical notes, prescriptions and tests (FR-21–22), fee reports (FR-25), and additional history, audit and restore checks (NFR-07–09). A quoted fee or a sample ledger entry does not prove collection.
- **Blocked on policy** are adult permissions, guest identity and clinical access (D1–D3), employment combinations and who can cancel, reschedule or mark a missed visit (D4–D5), and reporting definitions, financial scope and recovery controls (D6–D8). Record team decisions before enforcing these rules.
- **Outside the local demo** are real patient records, live hospital scheduling, payment processing and production access. Hosting and live model verification require separate approval.
