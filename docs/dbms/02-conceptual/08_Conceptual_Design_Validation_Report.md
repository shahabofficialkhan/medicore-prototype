# 08  Design validation
All 51 V2.0 identifiers are traced (42 functional and nine quality requirements). All 14 original rule labels A01–A10, B01–B02, C01 and D01 are addressed, including the decision register and exclusion. U1–U5 are separately applied. Coverage means a documented disposition, not implementation testing. The model contains 34 entity types, 54 named associations between types including two identifying relationships, and three inheritance links. Eight associative types and two weak types are included. Six candidates are excluded, seven merged and two pending. Eight design recommendations were approved.

These are walkthroughs and structural checks, not software tests. Corrections are reflected in the model within the approved scope.

| Check | Problem and consequence | Affected concepts and correction | Basis |
|---|---|---|---|
| Booker identity | Merging maker with patient misattributes family visits. | Person books, Patient receives. Test a daughter booking for her father. | FR-07 A01 |
| Role overlap | A doctor seeking care could acquire chart access through work credentials. | Person overlaps roles. Check login purpose separately. | FR-13 H1 |
| Minor care | A family label could substitute for verified authority. | Require a current verified Grant to the named minor. | FR-04 A02 |
| Adult privacy | Booking could expose an adult’s results. | Reject reading if Can read is false even when Can book is true. | FR-05 U1 |
| Independent practice | Requiring employment would exclude an independent doctor. | Session selects Practice or Placement exclusively. | FR-14 A04 |
| Permanent term | Unlimited history could allow two simultaneous permanent terms. | Reject overlapping approved permanent periods, permit separately approved visits. | FR-29 U2 |
| Hospital ownership | A branch could point at the wrong hospital. | One owner per branch, validate same owner through Unit. | FR-27 A03 |
| Service versus specialty | A clinical discipline might be confused with a location. | Doctor shares Specialty. Unit localises Department. | FR-28 A03 |
| Staff isolation | A receptionist could view a second branch. | Match Staff Duty location, role and dates at access time. | FR-31 A05 |
| Encounter | An unattended reservation might be counted as care. | Zero consultations allowed. Count only completed encounters. | FR-20 A07 |
| Schedule | An old cancelled appointment could prevent reuse or cause a collision. | Retain Slot history and check one active claim across overlapping time. | FR-16 NFR-03 |
| History | A copied timeline could disagree with source events. | Derive summaries through patient visits and health items. | FR-10 U4 |
| Authorship | A result or order could lose its provenance. | Consultation identifies doctor. Preserve report source and version. | FR-21–22 U4 |
| Money | Quoted fees can overstate receipts. | One 2000 fee and one 500 receipt give 500 collected, not 2000. | FR-25 U5 |
| Inpatient care | One bed per admission would erase transfers. | One stay has consecutive Occupancies. Failed transfer leaves old bed intact. | FR-38–42 A09 |
| Replacement | A rejected move could destroy the original reservation. | Only an accepted change produces a successor. Preserve decision and notify patient. | FR-18 U3 |
| Weak identity | Bed 04 at two wards could collide. | Identify Bed with Ward. Identify Rx Line with Prescription. | FR-39 FR-22 |
| Quality controls | A conceptual graph cannot demonstrate atomicity, recovery or authorisation enforcement. | Carry forward race, rollback, access and restore tests. No implementation result claimed. | NFR-01–09 |
