# Evidence and limits

The full expansion takes every selected, alternate or implied key K and writes K → A for each attribute A outside K. That gives 207 single-right-side statements. For each alternate or implied key, keep only the arrow back to the selected key. All remaining attributes then follow by transitivity. The reduced set has 186 arrows. A grouped list and a minimal cover express the same basis here.

For every relation, the verification procedure computes X⁺ by starting with X and repeatedly adding each right side whose entire determinant is already present. The procedure stops at a fixed point. It checks mutual implication between the expanded set and the reduced cover. It then drops one determinant component at a time to test for extraneous attributes and removes each dependency in turn to test redundancy. No reduced dependency can be deleted.

For key enumeration, any attribute absent from all right sides is mandatory in every key. Starting with that set, the procedure tests all remaining combinations in increasing size and skips supersets of discovered keys. Exactly 48 minimal sets appear under the stated basis. Their business interpretation still depends on the three history assumptions. Each closure test is confined to one relation.

## Temporal proof
A stay cannot occupy two beds at once. If two different intervals for that stay started at the same instant, positive duration would make them overlap. C34–35 forbid that overlap. Thus (STAY_REFERENCE, ENTERED_AT) → MOVEMENT_CODE.

The same reasoning applies to a specific bed. The bed is identified by its ward and local number. Therefore (WARD_CODE, BED_NUMBER, ENTERED_AT) → MOVEMENT_CODE. Omitting the ward would confuse distinct beds numbered 04. Omitting the time would confuse successive uses of the same bed.

These implications hold for the approved positive intervals, including an open stay. They do not enforce the full no-overlap rule. Two overlapping intervals with different starts could pass the two uniqueness tests and still violate C34.

## Filtered or conditional dependencies

| Relation | Dependency | Scope | Why restricted |
|---|---|---|---|
| CHANGE | REPLACEMENT_REFERENCE → REQUEST_CODE | C04 • Present replacement values only | Many requests may lack successors. The optional reference is not a whole-relation key. |
| CHANGE | ORIGINAL_REFERENCE → REPLACEMENT_REFERENCE | C22 • Successful moves only | Rejected and cancelled attempts remain. Several requests can concern one original. |
| APPOINTMENT | SLOT_CODE → BOOKING_REFERENCE | C19 • Active claims only | Booking B1 is cancelled and B2 reserves the released slot. Both rows survive. |
| AFFILIATION | DOCTOR_CODE → AFFILIATION_CODE | C13 • Approved permanent terms active at one fixed instant | The doctor may have past permanent terms and simultaneous visiting contracts. |
| STAFF_DUTY | BRANCH_CODE → HOSPITAL_CODE | C11 • Branch specified | A branch has one owner. Organisation-wide duties may omit a branch. |
| SESSION | PRACTICE_CODE → DOCTOR_CODE | C16 • Independent sessions | The practice has one owner. Hospital sessions lack this practice value. |
| SESSION | PLACEMENT_CODE → DOCTOR_CODE | C14–16 • Hospital sessions | The assigned affiliation identifies the doctor. Independent sessions lack placement. |
| OCCUPANCY | STAY_REFERENCE → MOVEMENT_CODE and (WARD_CODE, BED_NUMBER) → MOVEMENT_CODE | C34 • Current intervals at a fixed instant | Closed intervals remain. Neither determinant identifies a movement across the entire history. |
| OCCUPANCY | Stay or full bed identity plus EXITED_AT → MOVEMENT_CODE | C34–35 • Closed intervals only | Positive intervals cannot end together for the same resource. Active rows lack exit times. |
| SLOT | SESSION_CODE, STARTS_AT → ENDS_AT and conversely with ENDS_AT | C17–18 • If every slot exactly matches the declared session duration | Confirm whether the duration is fixed or permits exceptions. Equal start times do not establish slot-code uniqueness. |
| SESSION | DOCTOR_CODE, STARTS_AT → SESSION_CODE | C18 • If every stored session is mutually exclusive for the doctor | The restriction on conflicting availability does not state whether historical or blocked sessions can coexist at the same start. |
| SESSION | PRACTICE_CODE, PLACEMENT_CODE → DOCTOR_CODE | C15–16 • Under an explicit absent-value convention only | Exactly one setting is present. Retain the two populated subsets above rather than assume nullable key semantics. |

## Join paths

| Question | Path | Meaning |
|---|---|---|
| Booking to practitioner | APPOINTMENT.SLOT_CODE → SLOT.SESSION_CODE → SESSION.DOCTOR_CODE | F39, F36, F33. The booked doctor is found along this path. It is not a column of APPOINTMENT. |
| Consultation consistency | CONSULTATION.BOOKING_REFERENCE → APPOINTMENT.SLOT_CODE → SLOT.SESSION_CODE → SESSION.DOCTOR_CODE | C26 requires equality with TREATING_DOCTOR_CODE. The local booking reference is already an alternate key. |
| Service ownership | UNIT.BRANCH_CODE → BRANCH.HOSPITAL_CODE and UNIT.DEPARTMENT_CODE → DEPARTMENT.HOSPITAL_CODE | C11 requires both results to agree. UNIT has no hospital attribute to remove. |
| Clinical patient | DIAGNOSIS.VISIT_CODE → CONSULTATION.BOOKING_REFERENCE → APPOINTMENT.PATIENT_CODE | Follow the visit to the patient. A booker is not necessarily the person diagnosed. |
| Bed location | OCCUPANCY.WARD_CODE → WARD.BRANCH_CODE and OCCUPANCY.STAY_REFERENCE → ADMISSION.BRANCH_CODE | C33 requires the same site. No branch attribute exists inside OCCUPANCY. |
| Receipt totals | PAYMENT.BOOKING_REFERENCE → APPOINTMENT.QUOTED_FEE | Several receipts can join to the same quote. Summing the quote after this join would overstate gross value. |

## Unsupported claims

| Relation | Do not assume | Reason |
|---|---|---|
| REGISTRATION | HOSPITAL_CODE, LOCAL_REFERENCE → REGISTRATION_CODE | L3 has not established local-number uniqueness. |
| UNIT | BRANCH_CODE, DEPARTMENT_CODE → UNIT_CODE | L3 explicitly leaves this pair’s uniqueness unconfirmed. |
| PERSON | CONTACT_PHONE → PERSON_CODE | A family may share a number. Contact is optional. |
| RX_LINE | MEDICINE_NAME → DOSE | Different instructions may refer to the same medicine. |
| REPORT | ORDER_CODE → REPORT_CODE | A corrected result may coexist with its predecessor. |
| GRANT | DELEGATE_CODE, PATIENT_CODE → GRANT_CODE | The same pair can have different authorisations over time. |
| ADMISSION | PATIENT_CODE → STAY_REFERENCE | A later admission creates a distinct stay. |
| OCCUPANCY | BED_NUMBER → WARD_CODE | Bed 04 can exist in several wards. |

## Historical events

| ID | Relation | Indistinguishable values | Impact |
|---|---|---|---|
| T15 | HOSPITAL_SETTING_HISTORY | Same changed preference, editor and time for one hospital | A second identical action is indistinguishable. A shared timestamp cannot establish edit order. |
| T23 | AFFILIATION_REVIEW | Same action, reviewer, time and reason for one affiliation | Two reviews can look identical at the stored precision. A reason also cannot be absent if it participates in the key. |
| T33 | CONSULTATION_AMENDMENT | Same correction, author, time and prior version for one consultation | The record cannot distinguish identical submissions or infer order solely from equal timestamps. |

## Review
Under this basis, RX_LINE has a composite key with non-key payload. No proper subset determines an instruction. OCCUPANCY has composite alternative keys. Their proper subsets do not determine non-prime attributes in the modelled cover. The ten key-only relations have no non-key payload. Their full-tuple keys give only trivial dependencies unless the business supplies a smaller determinant.

Selecting a primary identifier and then following an alternate key is transitive inference, but the intermediate is itself a key. That does not establish a transitive dependency through a non-key determinant. The branch and session subsets in the register need separate review. Joined paths must not be mistaken for local dependencies.

The first review decision concerns repeated historical actions. Retain the current set keys for this analysis. If the project must preserve identical submissions as distinct events, approve a separate event identity or an owner-scoped sequence before relying on those histories. No identifier has been added.

Confirm whether session duration is exact for every slot and how overlapping inactive sessions are represented. Retain the unresolved L2–L4 and H1–H8 details in the approved logical package. No normal form has been assigned, and no relation has been decomposed.
