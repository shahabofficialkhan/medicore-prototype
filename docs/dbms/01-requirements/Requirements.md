# SWCare • Requirements V2.0

Reading copy of the original specification. The signed-off conceptual and logical packages record the later scope decisions. See the Word original for formatted references.

COMSATS UNIVERSITY ISLAMABAD    /    LAHORE CAMPUS

SWCare

Healthcare Management System

Comprehensive Database
Requirements Specification

VERSION 2.0     /     12 DECEMBER 2026

BS Software Engineering
Database Management Systems • Semester Project
Requirements engineering • Team review

## 2. Document Control and Version History

| Control | Value |
|---|---|
| Document | SWCare — Comprehensive Database Requirements Specification |
| Release | Version 2.0 • Consolidated university submission draft |
| Status | For team review. Decisions in Section 17 remain open. |
| Scope owner | SWCare project team |
| Baseline | SWCare_Requirements.docx, original requirements 1–25 |
| Review boundary | Requirements only. Database design and implementation follow approval. |

## Revision history in preparation order

| Source | Contribution |
|---|---|
| Original | 19 functional and six non-functional requirements for outpatient operations. |
| V2 review | Separated the baseline from twelve proposed additions numbered 26–37. |
| V2.1 addendum | Explicit approval added basic inpatient requirements 38–42, including general wards and ICU beds. |
| Consolidated 2.0 | Uses the release label requested in the latest brief. Retains the approved inpatient addition and replaces the draft numbering with FR and NFR identifiers. |

## Reading the specification

Unmarked requirements reflect the original baseline, explicit approvals or instructions in the latest brief. Items marked Proposed require a team decision. Where a requirement cites a decision, only the identified policy is open. Section 16 maps every original ID to the revised wording.

The functional catalogue groups each responsibility under one primary user category. Shared actions refer to the same underlying information. The number of requirements does not imply a number of database tables.

## 3. Table of Contents

2.  Document Control and Version History 2

3.  Table of Contents 3

4.  Project Overview 4

5.  Project Objectives 4

6.  Project Scope 4

7.  Stakeholders and User Categories 5

8.  System Overview 5

9.  Patient Functional Requirements 6

10.  Doctor Functional Requirements 7

11.  Hospital Functional Requirements 8

12.  Non-Functional Requirements 10

13.  Business Rules 11

14.  Optional Modules 12

15.  Scope Limitations 12

16.  Requirements Traceability Matrix 13

17.  Outstanding Business Decisions 15

18.  Assumptions and Constraints 16

19.  Glossary 16

20.  References 17

## 4. Project Overview

SWCare connects patients, doctors and hospitals in Pakistan. Its primary workflow is outpatient care. A hospital may also admit a patient, allocate a bed, transfer the patient between a general ward and an intensive care unit (ICU), and record discharge.

The database must answer three separate questions. Who reserved the visit? Who received care? Which practitioner and location were responsible at the time? A shared family account or later branch change must not obscure those answers.

## 5. Project Objectives

Identity  Reuse personal details while preserving separate patient histories and the identity of each booker.

Scheduling  Prevent conflicting reservations and preserve the original booking when a change fails.

Operations  Support branch-specific outpatient department (OPD) lists and basic inpatient department (IPD) occupancy.

Reporting  Reconcile dashboard counts to individual registrations, appointment outcomes, consultations and stays.

Privacy  Restrict information to the authorised person, purpose and location.

## 6. Project Scope

| Status | Coverage |
|---|---|
| Included | Accounts, authorised family profiles, doctor and hospital directories, branches, departments, staff, scheduling, OPD, notifications and basic IPD. |
| Conditional | Adult delegation policy, guest access, consultation detail, prescriptions, external results, medical uploads and fee reporting. |
| Deferred | Operational laboratories, pharmacies, emergency care, queues, billing and financial settlement. See Sections 14–15. |

## 7. Stakeholders and User Categories

| Actor | Permitted work | Boundary |
|---|---|---|
| Patient | Maintain personal details, book visits and read own history. | Another patient’s information requires authority. |
| Booker | Arrange a visit and retrieve authorised reservation details. | Booking alone cannot establish clinical access. |
| Guardian | Manage a verified minor’s profile and authorised information. | Authority applies to the named dependent. |
| Doctor | Publish schedules, review assigned patients and complete consultations. | Affiliation alone gives no blanket chart access. |
| Administrator | Manage an organisation, branches, staff and roster approvals. | Hospital permissions stop at the organisation boundary. |
| Receptionist | Search local patients, retrieve appointments and record check-in. | Only assigned locations and permitted duties. |
| IPD operator | Record admissions, bed movements and discharge if assigned. | A duty of authorised staff. No new login category is assumed. |

## 8. System Overview

Registration  A sign-in account authenticates a person. A patient profile identifies the recipient of care. Hospital registration records a local relationship. None of these events alone creates a reservation.

Outpatient visit  A doctor offers time at a location or online. A booker selects a patient and slot. Confirmation reserves time. Reception records physical arrival. The treating doctor records completion.

Inpatient stay  Admission opens a distinct stay. A transfer changes the occupied bed within the branch. Discharge closes the stay. Completing an OPD appointment never opens an admission automatically.

History  The patient timeline and category lists retrieve the same events. The doctor sees authorised activity. The hospital aggregates events within its assigned scope.

## Example • Family booking

A daughter books her father’s visit. Her activity includes the reservation. His completed visit identifies his doctor and branch. Whether she can read a released report depends on a separate authorisation decision.

## 9. Patient Functional Requirements

FR-01   Account access.  Patients can register, sign in with a unique login identifier and update their own account and security details.

FR-02   Reusable profile.  Store full name, birth date, gender, email, phone and address. Reuse the selected patient’s details at booking. Editing a dependent must leave the account holder’s profile unchanged.

FR-03   Family profiles.  An account holder can manage their own profile and multiple authorised dependents. Keep each patient’s identity and history distinct even when contact details match.

FR-04   Guardian access.  A verified parent or legal guardian can manage the named minor’s profile and view information covered by the recorded authority. Reject access after authority ends.

FR-05   Adult delegation · Proposed D1.  Let an adult grant booking and medical reading separately or together. Record the parties, permissions, effective date and revocation. Reject actions outside the current grant.

FR-06   Provider search.  Find doctors by specialty and hospitals by branch. Show approved practitioners, professional details, practice location, consultation modes and available times.

FR-07   Reservation.  For one selected slot, record the booker and one patient, even for self-booking. Return a unique reference, confirmation time, doctor, date, time, mode and applicable location. Guest policy remains open under D2.

FR-08   Booking history.  Filter past and upcoming reservations by date and status. Show the attendee, reference, doctor, hospital and branch or independent practice, mode, time and any linked replacement. Distinguish cancelled, rescheduled, missed and completed visits.

FR-09   Change requests.  A patient or authorised booker can request cancellation or a different time and retrieve the request status. Record the patient’s response to alternatives and retain the final decision, actor and time.

FR-10   Care timeline.  Show completed visits by date for the patient who received care. Provide separate doctor, hospital and branch histories from those visits. Include only authorised released items from approved clinical categories.

FR-11   Health profile · Proposed D3.  Patients may report conditions, allergies and current medicines. Retain source and date separately from professional verification. Allow document uploads with owner, author or source, date and category.

FR-12   Notifications.  Record recipient, event, scheduled time and read status for confirmations, reminders, changes and account alerts. If approved, notify authorised recipients of released results and prescription changes without including clinical details.

## 10. Doctor Functional Requirements

FR-13   Professional account.  Doctors can register, authenticate and maintain professional name, contact details, qualifications, specialties, experience and independent practice details.

FR-14   Practice settings.  Allow independent work without affiliation and work at multiple approved hospitals. Show each affiliation’s type, dates, assigned branches and review status. Employment limits remain open under D4.

FR-15   Session planning.  Doctors define working days and hours, multiple daily sessions, slot duration, branch or independent practice and online or in-person mode. Require a physical address for in-person care.

FR-16   Availability.  Show available, booked and blocked times. Record temporary or emergency unavailability with dates, reason and actor. Prevent new claims during the block and list existing bookings needing action.

FR-17   Calendar.  Retrieve daily, weekly and monthly schedules for a selected date. Each entry shows patient, timing, location, mode, booking status, arrival and completion. Doctors can record a missed visit under D5.

FR-18   Doctor-initiated changes.  Record the affected reservation, reason, requested action, alternative slots and patient response. Preserve the original reference and link any confirmed replacement. Apply the agreed policy under D5.

FR-19   Patient directory.  Find assigned patients and patients previously seen within the doctor’s current authority. Retrieve profiles, relevant past consultations and follow-up history. Restrict diagnoses, allergies, medications, prescriptions and results to authorised clinical scope.

FR-20   Consultation completion.  The treating doctor records the patient, appointment, doctor, consultation date and completion status. A confirmed booking alone cannot create a completed consultation.

FR-21   Clinical detail · Proposed D3.  Attach complaint, symptoms, observations, relevant vital measurements, diagnosis, treatment plan and follow-up instructions to a consultation. Record author, amendments and release status.

FR-22   Prescriptions and tests · Proposed D3.  Record prescribed medicines and instructions separately from dated test requests. Link each external result to its patient and relevant request. Record source, review and publication separately from ordering.

FR-23   Activity report.  Show today’s and upcoming visits, open slots, pending actions, cancellations, missed visits, completed consultations and distinct patients seen. Derive monthly new and returning counts using D6.

FR-24   Professional alerts.  Record new bookings, cancellations, change requests, schedule changes and affiliation decisions for the responsible doctor.

FR-25   Fee summary · Proposed D7.  Preserve the agreed PKR fee for each booking. Sum completed visit values by doctor, setting, day and month. Identify missing fees separately. Do not label these sums as collections or earnings.

## 11. Hospital Functional Requirements

FR-26   Hospital profile.  Register an organisation with name, official email, address, contact details, registration information, status and authorised administrators. Keep the organisation distinct from staff accounts.

FR-27   Branch directory.  Maintain multiple branches, each under exactly one hospital. Store branch name, address, contact details and status. Deactivation must preserve past visits, staff assignments and stays.

FR-28   Departments.  Create hospital departments with names, descriptions, status, participating branches and doctor assignments. Distinguish the organisational unit from the practitioner’s specialty.

FR-29   Affiliation review.  Administrators can review doctor qualifications and specialties, accept, reject or return requests for changes. Retain the requesting doctor, hospital, type, reviewer, decision date and status history.

FR-30   Doctor roster.  Maintain approved doctors, effective dates and branch and department assignments. Publication requires the relevant hospital’s approval. Preserve earlier assignments when terms end.

FR-31   Staff accounts.  Maintain individual administrator and receptionist logins, staff identity, contact details, role, activation status, permissions and assigned locations. Deactivation prevents further access while preserving earlier activity.

FR-32   Local patient registration.  Search and retrieve patients by hospital-specific reference or personal details. Record the patient, hospital and registration date independently of global account creation and appointments.

FR-33   Daily OPD list.  Filter the branch’s daily bookings by doctor and department. Show patient, reference, time, attendance and consultation status. Allow assigned reception staff to record arrival time against a booking.

FR-34   Schedule oversight.  Administrators can review relevant approved doctors’ sessions, available and booked slots, temporary blocks and conflicts within their hospital. Doctors maintain their own availability.

FR-35   Hospital dashboard.  Count branches, affiliated doctors, departments, registered patients and pending requests. Show daily bookings, completed visits and waiting patients using the definition in D6.

FR-36   Operational reports.  Filter registrations, appointments, OPD outcomes and staff assignments by period and applicable branch, department or doctor. Each total must reconcile with the authorised source records.

FR-37   Settings.  Administrators maintain access assignments and notification preferences for their organisation. Record the affected scope, editor and change time.

## 11.1  Basic inpatient management

The approved extension covers admission, location changes and discharge. A general ward and an ICU use the same bed assignment process.

FR-38   Admission.  Authorised staff open a stay with a unique admission reference, patient, branch, responsible doctor, admission time and first bed. Readmission creates a new reference.

FR-39   Ward and bed availability.  Maintain wards by branch, ward name and type (general or ICU). Identify a bed by its number within the ward. Display occupied and available beds for the selected location.

FR-40   Transfer.  Move the patient to an available bed in the same branch. Record previous and new beds, transfer time and responsible doctor under the original admission. Retain every prior assignment.

FR-41   Discharge.  Record discharge time and responsible doctor, close the current bed assignment and release the bed together. Preserve the complete stay.

FR-42   Stay history and totals.  Authorised staff can retrieve a patient’s stays and chronological movements within their branch. Count current inpatients, available beds by ward and daily admissions and discharges.

## Worked example • One stay

| Event | Occupancy after the event | Daily effect |
|---|---|---|
| Monday 09:00 | General ward, bed 04 | One admission |
| Monday 15:00 | ICU, bed 02. Bed 04 released. | One transfer |
| Tuesday 11:00 | General ward, bed 07. ICU bed released. | One transfer |
| Wednesday 10:00 | No occupied bed for this stay. | One discharge |

## Acceptance check

If the ICU bed is already occupied, the transfer fails. The patient remains in bed 04 and the occupied ICU bed keeps its original patient. No transfer enters either history.

## 12. Non-Functional Requirements

NFR-01   Access isolation.  Reject every attempted read or update outside the actor’s role, assigned location and current patient authorisation. Test an unrelated patient, a receptionist from another branch and an expired grant.

NFR-02   Credential protection.  Stored credentials must not reveal original passwords. Credentials must be absent from profile exports, dashboards and reports.

NFR-03   Concurrent booking.  For two valid simultaneous requests for the same free slot, exactly one succeeds. Reject overlapping confirmed visits for the same doctor even across different sites or modes.

NFR-04   Reliable updates.  Reservation and slot claim succeed or fail together. A failed reschedule preserves the original confirmation. A failed bed move leaves both beds unchanged.

NFR-05   Record integrity.  Reject missing required participants, references to nonexistent records, end times at or before slot start and branch assignments belonging to another hospital. Preserve existing valid data on rejection.

NFR-06   Persistence.  After a normal restart, each confirmed booking remains retrievable by the same reference with its patient, doctor, time, mode and status unchanged.

## Additional quality controls • Proposed D8

NFR-07   Historical accuracy.  After branch deactivation, doctor reassignment or rescheduling, retrieve the original date, location, participants and outcome. Reconcile dashboard counts against a fixed sample with duplicate specialties.

NFR-08   Auditability and confidentiality.  For each grant change, appointment change and authorised clinical read or amendment, record actor, subject, action and time. Restrict log access and omit passwords and clinical text. Verify revocation blocks the next access attempt.

NFR-09   Backup and recovery.  Restore a backup of fictional records to a separate test environment. Compare booking references, patient counts, admission totals and occupied beds at the backup point. Require zero missing or duplicated records in that sample.

## Minimum test evidence

For each check, retain the input, actor, expected outcome and observed result. Use a fictional family, two hospital branches and one doctor working at both locations to expose mistaken identity and scheduling conflicts.

## 13. Business Rules

A denotes a confirmed rule, B a proposed rule, C an unresolved decision and D an excluded workflow. The letter is part of each rule ID.

A01 • Identity  Each account has a unique login identifier. A booking has one booker and one patient. They may be the same person. Patient histories follow the recipient of care.

A02 • Minors  A verified parent or legal guardian can act only for the named minor within the recorded authority.

A03 • Organisation  Each branch belongs to one hospital. Department assignments must refer to a participating site. A specialty alone does not confer membership.

A04 • Affiliation  Independent work needs no hospital approval. A hospital publishes only doctors it has approved. Approval does not transfer to another hospital or establish permanent employment.

A05 • Staff  Separate logins identify administrators and receptionists. Reception is restricted to assigned locations. A hospital registration is distinct from a global account and a booking.

A06 • Time  Only available slots with positive duration can be confirmed. In-person visits require an address. A doctor cannot hold concurrent confirmed visits. Each confirmation has a unique reference.

A07 • Attendance  Confirmation, check-in and completion are separate events. Only the treating doctor records completion. An online visit does not require physical check-in.

A08 • History  Preserve original reservations and prior locations. A change request alone does not replace a confirmed booking. Failed updates preserve the prior valid state.

A09 • Beds  A stay occupies one bed at a time. Occupancy cannot overlap. Movement times cannot precede the current assignment. Discharge ends occupancy and prevents later transfers on that stay.

A10 • Confidentiality  Private records require authorisation. Credentials remain protected. Referenced history must survive a restart and must not become orphaned.

B01 • Clinical authorship  Associate clinical content with the patient and author. Patients may request corrections. Authorised clinicians append amendments without silently replacing signed entries. Release controls patient visibility.

B02 • Changes  For a proposed move, retain the old reservation until the replacement succeeds. Log emergency absence and notify affected people. No deadline is assumed.

C01 • Open policies  Adult access, guest identity and clinical scope await D1–D3. Employment combinations, change authority, emergency exceptions and missed visits await D4–D5. Reporting and controls await D6–D8.

D01 • Exclusions  Operational lab processing, dispensing, payment settlement and intensive care monitoring have no active business rules in this release.

## 14. Optional Modules

| Module | Possible later capability | Current boundary |
|---|---|---|
| Emergency care | Unscheduled registration, emergency arrival, unit assignment and disposition. | A doctor’s emergency absence is a scheduling exception. |
| Laboratory | Test catalogue, specimens, processing, validation and result release. | D3 considers orders and external reports only. An order is not a published result. |
| Pharmacy | Procurement, batches, expiry, stock movements and dispensing. | A prescription records instructions. It cannot prove supply or use. |
| Billing | Invoices, receipt allocation, credits and outstanding balances. | D7 considers completed visit value only. Cash collection requires receipt records. |
| OPD queue | Service-specific daily tokens and ordered waiting lists. | Check-in and a waiting count do not require queue positions. |

## Financial reporting boundary

Two completed consultations quoted at PKR 2,000 each represent PKR 4,000 in gross service value. Collection remains unknown without receipts. An invoice balance requires billed charges less allocated receipts and credits. Neither a hospital share nor a doctor’s earnings can be derived without contractual terms.

## 15. Scope Limitations

The explicit IPD approval covers general and ICU bed movements only. Surgery, operating theatres, bedside monitoring, inpatient billing, ambulance fleets, insurance, payroll, commissions, taxation, advanced accounting, blood banks and procurement are excluded.

The project also excludes live video delivery, AI clinical support, reviews and payment gateways. Appointment mode may be online. Notifications record events and recipients without requiring an external messaging provider.

The generic hospital example and repeated screenshots illustrate possible workflows. Their billing links, staff categories and department cardinalities do not override the team’s decisions.

## 16. Requirements Traceability Matrix

Keep preserves the original intent. Modify clarifies a constraint. Expand adds behaviour. All 25 original requirements remain represented. Conditional subparts retain their decision status.

| Old | Revised ID | Module | Rule | Change | Reason |
|---|---|---|---|---|---|
| 01 | FR-01, 13 | Accounts | A01 | Keep | Both users retain login and profile access. |
| 02 | FR-02–05, 08 | Patient | A01–02 | Expand | Separate reusable family profiles from account activity. |
| 03 | FR-06, 13 | Doctor | A03 | Expand | Add experience and keep specialty search. |
| 04 | FR-26 | Hospital | A03 | Modify | Separate organisation status from staff identity. |
| 05 | FR-27 | Hospital | A03, A08 | Expand | Retain inactive branch history. |
| 06 | FR-31 | Staff | A05 | Expand | Add activation and location scope. |
| 07 | FR-27–31, 37 | Admin | A03–05 | Expand | Add department and access duties. |
| 08 | FR-33 | OPD | A05, A07 | Modify | Tie arrival to one booking and site. |
| 09 | FR-14–15 | Doctor | A04, A06 | Keep | Independent work retains its own address. |
| 10 | FR-14, 29–30 | Roster | A04, C01 | Expand | Track rejection, dated terms and review. |
| 11 | FR-32 | Patient | A05 | Modify | Identify local registration independently. |
| 12 | FR-06, 30 | Directory | A04 | Keep | Show approved doctors by site. |
| 13 | FR-15–17, 34 | Schedule | A06 | Expand | Cover sessions, blocking and conflicts. |

## 16.1  Traceability  /  Original IDs 14–25

| Old | Revised ID | Module | Rule | Change | Reason |
|---|---|---|---|---|---|
| 14 | FR-07 | Booking | A01, A06 | Modify | Distinguish both parties and the slot. |
| 15 | FR-07, 15 | Booking | A06 | Keep | Keep online and physical location rules. |
| 16 | FR-07, 12 | Booking | A06 | Expand | Add alerts to the confirmation receipt. |
| 17 | FR-08–10 | Patient | A01, A08 | Expand | Separate reservations from visits received. |
| 18 | FR-17, 24 | Doctor | A07 | Expand | Add period views and activity totals. |
| 19 | FR-20 | Doctor | A07 | Modify | Identify the actual consultation and date. |
| 20 | NFR-01 | Access | A05, A10 | Expand | Check assignment and delegation boundaries. |
| 21 | NFR-02 | Security | A10 | Keep | Retain password protection and report exclusion. |
| 22 | NFR-03 | Booking | A06 | Expand | Test overlapping claims across locations. |
| 23 | NFR-04 | Updates | A08–09 | Expand | Cover failed reschedules and bed moves. |
| 24 | NFR-05 | Integrity | A03, A10 | Modify | Specify invalid links and time ranges. |
| 25 | NFR-06 | Recovery | A10 | Keep | Compare the same reservation after restart. |

## Additional coverage

V2.1 items 38–42 retain their numbers as FR-38–42 under A09. Family authorisation, notifications and change requests extend the original workflows. Clinical details and fees are conditional. NFR-07–09 are proposed assurance checks. Previous proposal numbers 26–37 are retired as identifiers.

## 17. Outstanding Business Decisions

Each row requires an explicit team decision. Recommendations guide the review and do not establish policy.

| ID | Recommended decision and reason | Information affected |
|---|---|---|
| D1 | Separate adult booking and clinical access by default. Allow both together by explicit choice. This prevents unintended family disclosure. | Patient, delegate, scope, verification, grant and revocation dates. |
| D2 | Keep guest booking for the prototype. Limit guests to their own receipt until identity is verified. Shared names or phones are unreliable. | Guest contact, receipt authority and verified patient link. |
| D3 | Start with visit history and a small clinician-authored summary. Defer uploads, detailed vitals, prescriptions and external results unless separately approved. | Select categories in FR-11, 21–22. Define author, correction, release and reader permissions. |
| D4 | Consider one active permanent hospital plus approved contract, visiting and independent work. A permanent post represents employment, a contract has agreed terms and a visiting role covers selected sessions. | Type, effective dates, site assignments and overlap checks. Confirm whether the permanent limit applies. |
| D5 | Require patient acceptance for a provider-proposed move. Let authorised staff resolve cancellations. Flag emergency blocks for review. Mark missed only after the visit ends without attendance. | Decide deadlines, decision maker, exceptions and evidence of online attendance. Preserve reason, actor, response and replacement. |
| D6 | Count waiting as checked in but not started. Count a patient as new to a doctor if their first completion falls in the period. Count others seen in that period as returning. | Requires a consultation start time and stable patient identity. Count each patient once per doctor per period. |
| D7 | Defer financial reporting unless required for assessment. If included, use quoted PKR fees on completed visits only. | Historical fee and currency. No receipt, balance or payroll records. |
| D8 | Approve the history, audit and restore checks for fictional data. They make changes and recovery testable. | Select authorised reviewers, backup frequency and retention period before implementation. |

## 18. Assumptions and Constraints

Academic setting  Use fictional data for demonstrations. The specification does not establish production readiness or legal compliance.

Time and money  Use Pakistan local time for demonstration reports and PKR for any approved fee examples. Treat session end as the boundary at which the next session may start.

Identity evidence  Verification is a required outcome for guardian access. The team must select a verification procedure before implementation. Do not infer authority from a shared address or surname.

Prototype constraints  The existing demo uses limited locations and open role selection. Neither limits the multi-branch requirement nor satisfies individual staff authentication. The prototype’s slot-based booking identity cannot preserve several historical reservations for one reused slot without revision.

Design boundary  No approved SWCare ERD or EERD was identified. This specification sets information needs and behaviour. The team will choose database structures after policy review.

## 19. Glossary

| Term | Meaning in SWCare |
|---|---|
| Account / patient | A login identifies an actor. The patient is the person receiving care, who may be represented by an authorised person. |
| Booker / guardian | A booker arranges a reservation. A verified guardian has defined authority for a minor. |
| Doctor / affiliation | A doctor provides care. An affiliation is a reviewed relationship with a hospital, distinct from a branch assignment. |
| Hospital / branch | The hospital is the organisation. A branch is one of its service locations. |
| Department / specialty | A department groups services at a hospital. A specialty describes professional expertise. |
| Staff | Individually identified workers acting within assigned roles and locations. |
| Slot / appointment | A slot is offered time. An appointment reserves that time for a patient. |
| Consultation / medical record | The consultation is the care event. Its medical record contains authorised clinical information. |
| OPD / IPD / ICU | Outpatient department, inpatient department and intensive care unit. An IPD stay may include several bed assignments. |

## 20. References

## Project sources

SWCare_Requirements.docx • Original 25 requirements. SWCare_Requirements_V2.docx • Proposal review. SWCare_Requirements_V2_1.docx • Approved basic IPD extension. The latest consolidated brief governs this edition.

SWCare UI/UX and System Design, Professional Presentation, ten supplied dashboard images, the generic hospital diagram, Lahore Demo directory and Phase 4 architecture draft informed the workflow review.

README.md   lib/booking-store.ts   tests/booking-store.test.ts

## Public workflow references

The links below document examples of user-facing behaviour. They do not establish SWCare policy or the internal database designs of other platforms.

01    Marham • Confirmation and payment at the clinic

02    oladoc • Professional profile, fees and video consultations

03    Healthwire • Hospital doctor roster by specialty

04    Sehat Kahani • Consultation history, prescriptions and notes

05    Zocdoc • Patient cancellation and rescheduling

06    Practo Ray • Clinic calendar and changes to appointments

07    MyChart • Scheduling video visits

08    MyChart • Separate proxy access for family members

09    OpenMRS • Location and service queues

10    OpenEMR • Encounter documentation, historical user guide

11    Bahmni • Laboratory orders and linked results

12    Bahmni • Product batches, expiry and stock movements

13    Practo Ray • Invoiced income reports

14    HL7 FHIR R5 • Practitioner roles, organisations, locations and periods

## Reference links

- https://github.com/shahabofficialkhan/medicore-prototype/blob/main/README.md

- https://github.com/shahabofficialkhan/medicore-prototype/blob/main/lib/booking-store.ts

- https://github.com/shahabofficialkhan/medicore-prototype/blob/main/tests/booking-store.test.ts

- https://www.marham.pk/online-consultation/request?d_id=66827&id=25

- https://oladoc.com/pakistan/lahore/dr/general-physician/muhammad-ahmad-physician/1801104

- https://healthwire.pk/hospitals/lahore/services-hospital/doctors

- https://www.sehatkahani.com/

- https://www.zocdoc.com/patient-help/en/articles/8724732-how-do-i-reschedule-or-cancel-my-appointment

- https://help.practo.com/practo-ray/calendar/calendar-overview/

- https://www.mychart.org/l/en-us/help/schedule-video-visit/

- https://www.mychart.org/l/en-us/help/proxy/

- https://openmrs.atlassian.net/wiki/spaces/docs/pages/1392443487

- https://www.open-emr.org/files/OpenEMR_4.0_Users_Guide.pdf#page=34

- https://bahmni.atlassian.net/wiki/spaces/BAH/pages/114206305/Lab%2BOrder%2BControl

- https://bahmni.atlassian.net/wiki/spaces/BAH/pages/13107215

- https://help.practo.com/practo-ray/reports/reports-on-income/

- https://www.hl7.org/fhir/practitionerrole.html
