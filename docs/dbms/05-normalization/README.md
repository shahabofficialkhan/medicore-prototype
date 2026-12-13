# SWCare normalization review

13 December 2026 · Approved by independent external review

The independent verdict supplied by the project owner approves [PR #15](https://github.com/shahabofficialkhan/medicore-prototype/pull/15) at `c9b7d6ed56c95abce63ec29addb83429f14f9b15` for normalization. The linked revision preserves the original 52-key evidence. [Current closures](../04-dependencies/02_Key_Closures.csv) and [current schema](../03-logical/SWCare_Relational_Schema.md) incorporate the owner-confirmed C18 amendment. No stored data was examined.

## 1NF · One value per attribute

All 43 relations (249 attribute positions) satisfy 1NF under the domain assumptions below. Each row has a key. Repeated facts occupy separate rows. No repeating column groups or nested relations are required. The table gives the grain of each row and the specific atomicity check.

Assume that postal and registration details, qualification, preference, experience, prior version, report result and clinical narratives each represent one value consumed as a whole. A missing optional value represents absence. Multiple phone numbers, coded result panels or individually queried vital readings packed into a text field would break this interpretation. FR-21 currently treats OBSERVATIONS as one note. Revisit that domain if measurements must be independently retrieved or trended.

For example, two medicines on prescription P7 occupy T37 rows (P7, 1) and (P7, 2). A ward to ICU transfer keeps one T40 stay and creates two T43 movements with different movement codes. The first exit equals the second entry. A discharge closes the last movement. Continuity and bed exclusivity are temporal checks.

## Relation evidence

The first key is the PK. Remaining keys include the two temporal occupancy keys. Non-prime means outside every listed candidate key. A dash means all attributes are prime. The synchronized schema and closure CSV above govern this table.

| Relation | Width | 1NF grain or domain check | Current keys | Non-prime attributes |
|---|---:|---|---|---|
| T01 PERSON | 8 | One contact per channel and one postal descriptor per address | (PERSON_CODE) | GIVEN_NAME, FAMILY_NAME, CONTACT_EMAIL, CONTACT_PHONE, STREET, CITY, POSTAL_DETAILS |
| T02 ACCOUNT | 6 | One login with one credential proof and purpose | (ACCOUNT_CODE) / (LOGIN) | CREDENTIAL_PROOF, LOGIN_PURPOSE, ACCOUNT_STATE, PERSON_CODE |
| T03 PATIENT | 3 | One patient profile per person | (PERSON_CODE) | BIRTH_DATE, GENDER |
| T04 GRANT | 11 | One delegation interval with separate permission flags | (GRANT_CODE) | RELATIONSHIP, AUTHORITY_BASIS, VERIFIED_AT, CAN_BOOK, CAN_READ, CAN_MANAGE, VALID_FROM, ENDS_AT, DELEGATE_CODE, PATIENT_CODE |
| T05 HEALTH_ITEM | 8 | One health item with one description and source | (ITEM_CODE) | CATEGORY, DESCRIPTION, RECORDED_AT, SOURCE, VERIFICATION, PATIENT_CODE, SUBMITTER_CODE |
| T06 NOTICE | 8 | One message for one recipient | (NOTICE_CODE) | EVENT_KIND, DUE_AT, READ_AT, MESSAGE, RECIPIENT_CODE, BOOKING_REFERENCE, AFFILIATION_CODE |
| T07 DOCTOR | 5 | One professional profile with a single experience summary | (PERSON_CODE) | PROFESSIONAL_NAME, EXPERIENCE, PROFESSIONAL_PHONE, PROFESSIONAL_EMAIL |
| T08 SPECIALTY | 2 | One specialty title | (SPECIALTY_CODE) | TITLE |
| T09 DOCTOR_SPECIALTY | 2 | One doctor and specialty pairing | (DOCTOR_CODE, SPECIALTY_CODE) | — |
| T10 DOCTOR_QUALIFICATION | 2 | One qualification per doctor row in this collection | (PERSON_CODE, QUALIFICATION) | — |
| T11 PRACTICE | 6 | One practice address per practice | (PRACTICE_CODE) | TITLE, STREET, CITY, POSTAL_DETAILS, DOCTOR_CODE |
| T12 BLOCK | 6 | One blocked interval and recording actor | (BLOCK_CODE) | STARTS_AT, ENDS_AT, REASON, RECORDED_BY, DOCTOR_CODE |
| T13 HOSPITAL | 10 | One registration descriptor and one address per hospital | (HOSPITAL_CODE) | TITLE, OFFICIAL_EMAIL, CONTACT_EMAIL, CONTACT_PHONE, STREET, CITY, POSTAL_DETAILS, REGISTRATION_DETAILS, STATE |
| T14 HOSPITAL_PREFERENCE | 2 | One preference per hospital row in this collection | (HOSPITAL_CODE, PREFERENCE) | — |
| T15 HOSPITAL_SETTING_HISTORY | 5 | One change to one preference per event | (SETTING_EVENT_CODE) | HOSPITAL_CODE, CHANGED_PREFERENCE, EDITOR, CHANGED_AT |
| T16 BRANCH | 9 | One branch address with single contact values | (BRANCH_CODE) | TITLE, STREET, CITY, POSTAL_DETAILS, CONTACT_EMAIL, CONTACT_PHONE, STATE, HOSPITAL_CODE |
| T17 DEPARTMENT | 5 | One department description | (DEPARTMENT_CODE) | TITLE, DESCRIPTION, STATE, HOSPITAL_CODE |
| T18 UNIT | 4 | One department and branch pairing | (UNIT_CODE) / (DEPARTMENT_CODE, BRANCH_CODE) | SERVICE_STATE |
| T19 STAFF | 4 | One staff profile with single work contacts | (PERSON_CODE) / (STAFF_NUMBER) | WORK_PHONE, WORK_EMAIL |
| T20 STAFF_DUTY | 7 | One role and scope per duty interval | (DUTY_CODE) | ROLE, VALID_FROM, ENDS_AT, HOSPITAL_CODE, STAFF_CODE, BRANCH_CODE |
| T21 DUTY_PERMISSION | 2 | One permission per duty row in this collection | (DUTY_CODE, PERMISSION) | — |
| T22 AFFILIATION | 9 | One affiliation period and decision | (AFFILIATION_CODE) | ARRANGEMENT, REQUESTED_AT, DECISION, EFFECTIVE_FROM, ENDS_AT, DOCTOR_CODE, HOSPITAL_CODE, REVIEWER_STAFF_CODE |
| T23 AFFILIATION_REVIEW | 6 | One review action per event with optional reason | (REVIEW_EVENT_CODE) | AFFILIATION_CODE, REVIEW_ACTION, REVIEWER, REVIEWED_AT, REASON |
| T24 PLACEMENT | 5 | One unit assignment per placement interval | (PLACEMENT_CODE) | VALID_FROM, ENDS_AT, AFFILIATION_CODE, UNIT_CODE |
| T25 SESSION | 8 | One schedule interval with one slot duration | (SESSION_CODE) | STARTS_AT, ENDS_AT, MODE, SLOT_DURATION, DOCTOR_CODE, PRACTICE_CODE, PLACEMENT_CODE |
| T26 SLOT | 4 | One reservable interval | (SLOT_CODE) / (SESSION_CODE, STARTS_AT) / (SESSION_CODE, ENDS_AT) | — |
| T27 APPOINTMENT | 10 | One booking occurrence with separate amount and currency | (BOOKING_REFERENCE) | CONFIRMED_AT, OUTCOME, ARRIVAL_TIME, QUOTED_FEE, CURRENCY, BOOKER_CODE, PATIENT_CODE, SLOT_CODE, CHECKIN_STAFF_CODE |
| T28 CHANGE | 13 | One request with at most one final response | (REQUEST_CODE) | ACTION, REASON, REQUESTED_AT, DECISION, DECIDED_AT, RESPONSE, RESPONDED_AT, DECIDED_BY, REQUESTER_CODE, ORIGINAL_REFERENCE, REPLACEMENT_REFERENCE, RESPONDER_CODE |
| T29 CHANGE_SLOT | 3 | One offered slot per request and slot pair | (REQUEST_CODE, SLOT_CODE) | ACCEPTED_AT |
| T30 REGISTRATION | 5 | One hospital reference per registration | (REGISTRATION_CODE) / (HOSPITAL_CODE, LOCAL_REFERENCE) | REGISTERED_AT, PATIENT_CODE |
| T31 CONSULTATION | 10 | One clinical narrative per text field with symptoms in T32 | (VISIT_CODE) / (BOOKING_REFERENCE) | STARTED_AT, COMPLETED_AT, COMPLAINT, OBSERVATIONS, PLAN, FOLLOW_UP, RELEASE_STATE, TREATING_DOCTOR_CODE |
| T32 CONSULTATION_SYMPTOM | 2 | One symptom per visit row in this collection | (VISIT_CODE, SYMPTOM) | — |
| T33 CONSULTATION_AMENDMENT | 6 | One correction and one prior version value per event | (AMENDMENT_CODE) | VISIT_CODE, CORRECTION, AUTHOR, AMENDED_AT, PRIOR_VERSION |
| T34 DIAGNOSIS | 4 | One diagnostic finding | (FINDING_CODE) | DESCRIPTION, RECORDED_AT, VISIT_CODE |
| T35 PAYMENT | 6 | One receipt with one amount and currency | (RECEIPT_REFERENCE) | AMOUNT, CURRENCY, RECEIVED_AT, METHOD, BOOKING_REFERENCE |
| T36 PRESCRIPTION | 4 | One prescription header with medicines in T37 | (PRESCRIPTION_CODE) | ISSUED_AT, RELEASE_STATE, VISIT_CODE |
| T37 RX_LINE | 6 | One medicine and dose regimen per numbered line | (PRESCRIPTION_CODE, LINE_NUMBER) | MEDICINE_NAME, DOSE, FREQUENCY, DURATION |
| T38 TEST_ORDER | 5 | One requested test | (ORDER_CODE) | TEST_NAME, REQUESTED_AT, ORDER_STATE, VISIT_CODE |
| T39 REPORT | 9 | One result narrative per order version | (REPORT_CODE) / (ORDER_CODE, VERSION_NUMBER) | IS_CURRENT_RELEASED, SOURCE, RESULT, RECEIVED_AT, REVIEWED_AT, RELEASED_AT |
| T40 ADMISSION | 6 | One inpatient stay with movements in T43 | (STAY_REFERENCE) | ADMITTED_AT, DISCHARGED_AT, PATIENT_CODE, BRANCH_CODE, DISCHARGE_DOCTOR_CODE |
| T41 WARD | 4 | One ward with one type including ICU where applicable | (WARD_CODE) | TITLE, WARD_TYPE, BRANCH_CODE |
| T42 BED | 2 | One numbered bed in one ward | (WARD_CODE, BED_NUMBER) | — |
| T43 OCCUPANCY | 7 | One bed assignment interval with one responsible doctor | (MOVEMENT_CODE) / (STAY_REFERENCE, ENTERED_AT) / (WARD_CODE, BED_NUMBER, ENTERED_AT) | EXITED_AT, RESPONSIBLE_DOCTOR_CODE |

## 2NF · Partial dependencies

Under the approved cover every nontrivial determinant is a candidate key. A proper subset of a minimal key cannot contain any candidate key, so no rule can extend its closure. No non-prime attribute depends on part of any candidate key. This includes alternate keys. In T37 neither prescription nor line number alone determines the dose. In T29 acceptance belongs to the request and offered slot together. T43 requires the entire stay/time or bed/time combination.

## 3NF and BCNF · Determinants

For all 209 rules in the approved minimal cover, the left side determines its entire relation. Any nontrivial implied FD must start a closure expansion by containing one such determinant. Its left side is therefore a superkey. The six relations with no nontrivial rules satisfy the criterion vacuously. All 43 satisfy BCNF and consequently 3NF under this basis. No decomposition is proposed. The identity mapping preserves the full relation contents and dependencies.

This result depends on the completeness of the supplied business FDs. In particular, branch determines hospital for branch-specific duties only. Active bookings, accepted replacements, current reports and active affiliations have filtered uniqueness. Joined information and interval constraints stay separate from unconditional local FDs.

## Correction record

On 13 December 2026 the owner confirmed exact elapsed time on one common timeline for all stored slots, including history. No rounding, truncation or ambiguous local times are allowed. ENDS_AT equals STARTS_AT plus the session’s fixed SLOT_DURATION. Subtraction recovers the start, so (SESSION_CODE, ENDS_AT) is also a key. Other H7 conventions remain open.

The session alone allows multiple slots. Different sessions can end slots at the same instant. Each singleton therefore closes only to itself. The pair derives STARTS_AT via FD209 and then SLOT_CODE via FD120. EX240 follows transitively. All four T26 attributes are prime. BCNF still holds.

The external reviewer accepted the mathematics and no-decomposition result for the original basis. The amended inventory has 43 PKs, eight declared AKs and two derived occupancy keys. The recalculation covers 53 keys, 69 component removals, 240 expanded dependencies and 209 reduced dependencies. The six relations without nontrivial FDs are unchanged.

| Reconciled entries | Change |
|---|---|
| T12 and T28 | Restored F67 and F71 in summaries and signatures |
| T15, T23 and T33 | Restored dedicated event keys and actor references. Review reason is optional. |
| T29 | Restored ACCEPTED_AT |
| T39 | Restored version number, current flag and order/version key |

## Open policies

Carried forward from the [integrity register](https://github.com/shahabofficialkhan/medicore-prototype/tree/c9b7d6ed56c95abce63ec29addb83429f14f9b15/docs/dbms/03-logical/05_Integrity_Constraints_Register.md). H7 remains open for general reporting conventions. C34 already specifies positive half-open occupancy intervals with second precision.

| ID | Area | Open scope and existing decisions |
|---|---|---|
| H1 | Account switching | Separate purpose-specific accounts are retained. Decide whether switching contexts in one login is allowed. |
| H2 | Guest and minor verification | Define matching, guardian proof, revocation evidence and authority expiry. No matching by name or phone alone. |
| H3 | General outpatient service | Use a Unit for every hospital session. Decide whether future general OPD can operate without a department. |
| H4 | Visit exceptions | One final response is stored per CHANGE request. Emergency override, no-show deadline and online attendance evidence remain open. Scheduling policy defines active/bookable sessions for overlap checks. |
| H5 | Clinical release | Determine handling of unsolicited reports, uploads, correction authority and who can release records. No unsolicited report relation added. |
| H6 | Payments | Define fee timing, prepayment, refund, overpayment and currency policy before calculating balances. |
| H7 | Time and reporting | Confirm day and month boundaries, time conventions and whether intervals use inclusive start and exclusive end. Adjacent transfers must remain possible. |
| H8 | Assurance | Set reviewer, retention and backup targets. A general audit relation remains outside this mapping. |

## Final external decision

The owner supplied the final independent verdict for PR #16 (`f578ac7`). Normalization is approved through BCNF under the 53-key basis. No decomposition is required. SQL DDL and physical implementation require team authorization and any required formal GitHub approval.

The independent retest confirmed the closures and key minimality, equivalence of the expanded basis and cover, and irreducibility. The duplicate OCCUPANCY labels were removed from the grouped register after review. The three keys and their dependencies remain unchanged.
