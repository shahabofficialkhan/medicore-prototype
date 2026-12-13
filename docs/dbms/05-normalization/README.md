# SWCare normalization review

13 December 2026 · Draft for independent review

The independent verdict supplied by the project owner approves [PR #15](https://github.com/shahabofficialkhan/medicore-prototype/pull/15) at `c9b7d6ed56c95abce63ec29addb83429f14f9b15` for normalization. The [FD evidence](https://github.com/shahabofficialkhan/medicore-prototype/tree/c9b7d6ed56c95abce63ec29addb83429f14f9b15/docs/dbms/04-dependencies) and [original checksums](https://github.com/shahabofficialkhan/medicore-prototype/tree/c9b7d6ed56c95abce63ec29addb83429f14f9b15/docs/dbms/SHA256SUMS) remain frozen. This document records the next analysis. Its conclusions apply to the logical design. No stored data was examined.

## 1NF · One value per attribute

All 43 relations (249 attribute positions) satisfy 1NF under the domain assumptions below. Each row has a key. Repeated facts occupy separate rows. No repeating column groups or nested relations are required. The table gives the grain of each row and the specific atomicity check.

Assume that postal and registration details, qualification, preference, experience, prior version, report result and clinical narratives each represent one value consumed as a whole. A missing optional value represents absence. Multiple phone numbers, coded result panels or individually queried vital readings packed into a text field would break this interpretation. FR-21 currently treats OBSERVATIONS as one note. Revisit that domain if measurements must be independently retrieved or trended.

For example, two medicines on prescription P7 occupy T37 rows (P7, 1) and (P7, 2). A ward to ICU transfer keeps one T40 stay and creates two T43 movements with different movement codes. The first exit equals the second entry. A discharge closes the last movement. Continuity and bed exclusivity are temporal checks.

## Relation evidence

The first key is the PK. Remaining keys include the two temporal occupancy keys. Non-prime means outside every listed candidate key. A dash means all attributes are prime. The [corrected schema](https://github.com/shahabofficialkhan/medicore-prototype/tree/c9b7d6ed56c95abce63ec29addb83429f14f9b15/docs/dbms/03-logical/SWCare_Relational_Schema.md) supplies the attributes and the [closure CSV](https://github.com/shahabofficialkhan/medicore-prototype/tree/c9b7d6ed56c95abce63ec29addb83429f14f9b15/docs/dbms/04-dependencies/02_Key_Closures.csv) supplies the approved key inventory.

| Relation | Width | 1NF grain or domain check | Approved keys | Non-prime attributes |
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
| T26 SLOT | 4 | One reservable interval | (SLOT_CODE) / (SESSION_CODE, STARTS_AT) | ENDS_AT |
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

For all 208 rules in the approved minimal cover, the left side determines its entire relation. Any nontrivial implied FD must start a closure expansion by containing one such determinant. Its left side is therefore a superkey. The six relations with no nontrivial rules satisfy the criterion vacuously. All 43 satisfy BCNF and consequently 3NF under this basis. No decomposition is proposed. The identity mapping preserves the full relation contents and dependencies.

This result depends on the completeness of the supplied business FDs. In particular, branch determines hospital for branch-specific duties only. Active bookings, accepted replacements, current reports and active affiliations have filtered uniqueness. Joined information and interval constraints stay separate from unconditional local FDs.

## Findings for independent review

1. **T26 end time.** C18 specifies a fixed slot duration per session across history. With exact elapsed-time arithmetic on a common timeline, equal session and end imply equal start by subtraction. The approved session/start key then identifies the slot. Neither session nor end alone must be unique. Thus (SESSION_CODE, ENDS_AT) is an additional semantic candidate key under that interpretation. FD118–121 alone leave the pair unchanged. With the duration rule its closure includes STARTS_AT and SLOT_CODE, making ENDS_AT prime and yielding 53 keys if accepted. This preserves BCNF. Confirm timestamp semantics and whether to supplement the formal basis in a later revision. The approved 52-key calculation stands for its stated basis.
2. **Source consistency.** The detailed [relation register](https://github.com/shahabofficialkhan/medicore-prototype/tree/c9b7d6ed56c95abce63ec29addb83429f14f9b15/docs/dbms/03-logical/02_Relation_Register.md) differs from the corrected schema in T12, T15, T23, T28, T29, T33 and T39. For example T15 still shows a composite event key. Use SETTING_EVENT_CODE for this analysis. Synchronize those entries and the earlier diagrams in a later documentation revision.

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

## Review request

Check the 1NF domain assumptions against requirements, test all composite determinants including alternate keys, and look for omitted business dependencies. Resolve the T26 interpretation explicitly. Return approval or changes required with relation identifiers. SQL DDL and physical implementation await completed normalization review.
