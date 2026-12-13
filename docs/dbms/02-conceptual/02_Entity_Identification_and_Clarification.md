# 02  Candidate decisions
Each included type has a distinct identity, relationship or lifecycle. IPD is an approved extension.

| Candidate | Module | Evidence | Rule | Type | Need | Decision | Definition and separate purpose |
|---|---|---|---|---|---|---|---|
| Person | Shared | FR-01, FR-02, FR-07, FR-13, FR-31 | A01 | Strong | Core | Include | One human across contexts. Keeps booker identity independent of treatment. |
| Account | Shared | FR-01, FR-13, FR-31 | A01 A10 | Strong | Core | Include | A sign-in identity. Can be disabled without deleting the human. |
| Patient | Patient | FR-02, FR-03, FR-10 | A01 | Subtype | Core | Include | Recipient of care. Retains visits without needing the booker’s login. |
| Grant | Patient | FR-03, FR-04, FR-05 | A02 U1 | Associative | Core | Include | Authority for one person over a named patient. Rights change independently of kinship. |
| Health Item | Patient | FR-11, FR-19 | U4 | Strong | Core | Include | Longitudinal condition, allergy or reported medicine. Its source and verification outlast a visit. |
| Notice | Shared | FR-12, FR-18, FR-24 | U3 A10 | Strong | Core | Include | One recipient’s event alert. Its read state is independent of the triggering action. |
| Doctor | Doctor | FR-13, FR-14, FR-20 | A04 | Subtype | Core | Include | Practitioner with professional identity. The same human may receive care separately. |
| Specialty | Doctor | FR-06, FR-13 | A03 | Strong | Core | Include | Shared clinical discipline. Search across doctors independently of hospital units. |
| Practice | Doctor | FR-14, FR-15 | A04 | Strong | Core | Include | An independent service setting. Its address is reused across sessions. |
| Affiliation | Doctor | FR-14, FR-29, FR-30 | A04 U2 | Associative | Core | Include | One requested or approved working arrangement. Its term and review survive later employment. |
| Placement | Hospital | FR-28, FR-30 | A03 A04 | Associative | Core | Include | Dated assignment of an approved practitioner to a branch service. Supports transfers between sites. |
| Hospital | Hospital | FR-26, FR-37 | A03 | Strong | Core | Include | Registered organisation controlling multiple sites. Distinct from employee accounts. |
| Branch | Hospital | FR-27 | A03 | Strong | Core | Include | A physical hospital site. Its own contact details and history persist after deactivation. |
| Department | Hospital | FR-28 | A03 | Strong | Core | Include | Hospital service group. It can operate at different branches. |
| Unit | Hospital | FR-28, FR-33 | A03 | Associative | Core | Include | One department’s service at a branch. It localises assignments and reporting. |
| Staff | Hospital | FR-31, FR-33 | A05 | Subtype | Core | Include | An individual hospital worker. Permissions follow assignments rather than identity alone. |
| Staff Duty | Hospital | FR-26, FR-31, FR-37 | A05 | Associative | Core | Include | A worker’s scoped responsibility. End dates protect records when access changes. |
| Registration | Hospital | FR-32 | A05 | Associative | Core | Include | Patient enrolment at a hospital. It can precede any booked care. |
| Session | Doctor | FR-15, FR-17 | A06 | Strong | Core | Include | A dated working interval offered by a doctor. Several may occur each day. |
| Slot | Shared | FR-15, FR-16 | A06 | Strong | Core | Include | A reservable interval. Retains identity across cancelled reservations. |
| Block | Doctor | FR-16, FR-18 | A06 U3 | Strong | Core | Include | A doctor’s unavailable interval. It may affect several settings at once. |
| Appointment | Shared | FR-07, FR-08, FR-33, FR-25 | A01 A06 U5 | Strong | Core | Include | A reservation for one patient made by a booker. Its reference survives later changes. |
| Change | Shared | FR-09, FR-18 | A08 U3 | Associative | Core | Include | A request linked to its original booking. It may fail or lead to a replacement. |
| Consultation | Clinical | FR-19, FR-20, FR-21 | A07 U4 | Strong | Core | Include | One care encounter. It has its own clinical lifecycle beyond confirmation. |
| Diagnosis | Clinical | FR-21 | U4 | Strong | Core | Include | A dated clinical finding. Several findings may be recorded in one visit. |
| Prescription | Clinical | FR-22 | U4 | Strong | Core | Include | Doctor-issued set of instructions. May have multiple medicines and separate issue dates. |
| Rx Line | Clinical | FR-22 | U4 | Weak | Core | Include | A medicine instruction local to one prescription. The same number recurs on other orders. |
| Test Order | Clinical | FR-22 | U4 | Strong | Core | Include | Request for one diagnostic test. An outstanding order has no report yet. |
| Report | Clinical | FR-22 | U4 | Strong | Core | Include | An external result version. Preserves the original if a correction arrives. |
| Payment | Shared | FR-25 | U5 | Strong | Core | Include | A recorded receipt against an appointment. Its date and amount differ from service value. |
| Admission | IPD | FR-38, FR-41, FR-42 | A09 | Strong | Extension | Include | One hospital stay. Readmission creates a new stay, while transfers do not. |
| Ward | IPD | FR-39 | A09 | Strong | Extension | Include | Named care area belonging to a site. ICU is one ward category. |
| Bed | IPD | FR-39, FR-40 | A09 | Weak | Extension | Include | Numbered capacity within one ward. A number can recur in other wards. |
| Occupancy | IPD | FR-38, FR-40, FR-41 | A09 | Associative | Extension | Include | Time-bounded bed use within a stay. Adjacent assignments preserve transfer history. |
## Fourteen distinctions for the viva
1. Account authenticates. Patient receives care, including when another person signs in.
2. Disabling a login cannot remove a doctor’s signed work.
3. Hospital controls the organisation. Branch anchors physical service.
4. Department belongs to a hospital. Specialty belongs to professional expertise.
5. A doctor persists across independent or changing affiliations.
6. A cancelled appointment never implies a delivered consultation.
7. Booker is a Person role. The patient may be the same or a different human.
8. Local registration records hospital enrolment, independent of global credentials.
9. A schedule groups sessions. A slot is a concrete selection within one.
10. Released time can be offered again without reusing a booking reference.
11. Prescription groups instructions. Medicine name describes a line, without dispensing.
12. Test order and report represent externally obtained results, not lab operations.
13. Quoted fees express service value. A payment evidences receipt.
14. A relationship label does not grant clinical rights. Grant scope and dates control actions.

| Candidate | Decision | Evidence | Rule | Classification and rationale |
|---|---|---|---|---|
| Booker | Merge | FR-07 | A01 | Person acting on a reservation, not a permanent kind of person. |
| Family link | Merge | FR-03 | U1 | Relationship label describes a grant. No family tree is required. |
| Administrator / receptionist | Merge | FR-31 | A05 | Dated duty roles can change or coexist. |
| Medical history | Merge | FR-10 | U4 | Derived timeline over patient events. |
| Schedule | Merge | FR-15 | A06 | Collection of dated sessions, slots and blocks. |
| Fee | Merge | FR-25 | U5 | Historical amount on a booking, unlike receipt activity. |
| Transfer | Merge | FR-40 | A09 | Adjacent bed intervals supply the before and after locations. |
| Medicine catalogue | Exclude | FR-22 | D01 | Prescription text suffices without stock control. |
| Laboratory operation | Exclude | FR-22 | D01 | Order and result have scope without internal processing. |
| Invoice | Exclude | FR-25 | D01 | No accounting lifecycle approved. |
| Payroll | Exclude | FR-25 | D01 | No employee settlement. |
| Insurance claim | Exclude | FR-25 | D01 | No claims processing. |
| Emergency episode | Exclude | FR-16 | D01 | Schedule interruption is not emergency service delivery. |
| Audit Event | Investigate | NFR-08 | A10 | General access logging requires approval. |
| Uploaded attachment | Investigate | FR-11 | B01 | File custody and release are unresolved. |
