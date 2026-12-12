# SWCare • Functional dependencies

The approved design contains 43 relations and 243 attribute positions. Its 43 selected keys include three provisional history keys. Three declared alternate keys and two keys implied by occupancy rules bring the working count to 48 key sets. The reduced cover contains 186 single-attribute dependencies.

The unit of analysis is one relation in one valid database state. X → Y means any two tuples agreeing on X agree on Y. The arrows describe logical determination, not the order in which events occur. No sample data is needed to infer a dependency from an approved uniqueness constraint.

The initial basis uses the declared identifiers plus two consequences of positive non-overlapping occupancy. The cover is minimal relative to this basis. Filtered subsets, joins and rules awaiting policy interpretation are listed separately. No additional dependency is inferred from a familiar column name.

Only mandatory values are used as unqualified determinants. For a nullable dependent, the key identifies the recorded state including whether the value is absent. No equality between unknown real-world values is presumed. An optional determinant is analysed only where present. Grouped right sides abbreviate individual arrows.

PK means the selected key, AK a declared alternate key and Derived a candidate implied by timing rules. Working PK identifies an entire historical tuple in the approved design. It does not prove a distinct business event. C01–C39 refer to the approved integrity register.

## Grouped dependencies

| ID | Relation | Key type | Determinant | Determines | Basis |
|---|---|---|---|---|---|
| T01 | PERSON | PK | PERSON_CODE | GIVEN_NAME, FAMILY_NAME, CONTACT_EMAIL, CONTACT_PHONE, STREET, CITY, POSTAL_DETAILS | C01 |
| T02 | ACCOUNT | PK | ACCOUNT_CODE | LOGIN, CREDENTIAL_PROOF, LOGIN_PURPOSE, ACCOUNT_STATE, PERSON_CODE | C01 |
| T02 | ACCOUNT | AK | LOGIN | ACCOUNT_CODE, CREDENTIAL_PROOF, LOGIN_PURPOSE, ACCOUNT_STATE, PERSON_CODE | C03 |
| T03 | PATIENT | PK | PERSON_CODE | BIRTH_DATE, GENDER | C01 |
| T04 | GRANT | PK | GRANT_CODE | RELATIONSHIP, AUTHORITY_BASIS, VERIFIED_AT, CAN_BOOK, CAN_READ, CAN_MANAGE, VALID_FROM, ENDS_AT, DELEGATE_CODE, PATIENT_CODE | C01 |
| T05 | HEALTH_ITEM | PK | ITEM_CODE | CATEGORY, DESCRIPTION, RECORDED_AT, SOURCE, VERIFICATION, PATIENT_CODE, SUBMITTER_CODE | C01 |
| T06 | NOTICE | PK | NOTICE_CODE | EVENT_KIND, DUE_AT, READ_AT, MESSAGE, RECIPIENT_CODE, BOOKING_REFERENCE, AFFILIATION_CODE | C01 |
| T07 | DOCTOR | PK | PERSON_CODE | PROFESSIONAL_NAME, EXPERIENCE, PROFESSIONAL_PHONE, PROFESSIONAL_EMAIL | C01 |
| T08 | SPECIALTY | PK | SPECIALTY_CODE | TITLE | C01 |
| T09 | DOCTOR_SPECIALTY | PK | DOCTOR_CODE, SPECIALTY_CODE | No nontrivial RHS | C01 |
| T10 | DOCTOR_QUALIFICATION | PK | PERSON_CODE, QUALIFICATION | No nontrivial RHS | C01 |
| T11 | PRACTICE | PK | PRACTICE_CODE | TITLE, STREET, CITY, POSTAL_DETAILS, DOCTOR_CODE | C01 |
| T12 | BLOCK | PK | BLOCK_CODE | STARTS_AT, ENDS_AT, REASON, RECORDED_BY, DOCTOR_CODE | C01 |
| T13 | HOSPITAL | PK | HOSPITAL_CODE | TITLE, OFFICIAL_EMAIL, CONTACT_EMAIL, CONTACT_PHONE, STREET, CITY, POSTAL_DETAILS, REGISTRATION_DETAILS, STATE | C01 |
| T14 | HOSPITAL_PREFERENCE | PK | HOSPITAL_CODE, PREFERENCE | No nontrivial RHS | C01 |
| T15 | HOSPITAL_SETTING_HISTORY | Working PK | HOSPITAL_CODE, CHANGED_PREFERENCE, EDITOR, CHANGED_AT | No nontrivial RHS | C01 / L1 |
| T16 | BRANCH | PK | BRANCH_CODE | TITLE, STREET, CITY, POSTAL_DETAILS, CONTACT_EMAIL, CONTACT_PHONE, STATE, HOSPITAL_CODE | C01 |
| T17 | DEPARTMENT | PK | DEPARTMENT_CODE | TITLE, DESCRIPTION, STATE, HOSPITAL_CODE | C01 |
| T18 | UNIT | PK | UNIT_CODE | SERVICE_STATE, DEPARTMENT_CODE, BRANCH_CODE | C01 |
| T19 | STAFF | PK | PERSON_CODE | STAFF_NUMBER, WORK_PHONE, WORK_EMAIL | C01 |
| T19 | STAFF | AK | STAFF_NUMBER | PERSON_CODE, WORK_PHONE, WORK_EMAIL | C03 |
| T20 | STAFF_DUTY | PK | DUTY_CODE | ROLE, VALID_FROM, ENDS_AT, HOSPITAL_CODE, STAFF_CODE, BRANCH_CODE | C01 |
| T21 | DUTY_PERMISSION | PK | DUTY_CODE, PERMISSION | No nontrivial RHS | C01 |
| T22 | AFFILIATION | PK | AFFILIATION_CODE | ARRANGEMENT, REQUESTED_AT, DECISION, EFFECTIVE_FROM, ENDS_AT, DOCTOR_CODE, HOSPITAL_CODE, REVIEWER_STAFF_CODE | C01 |
| T23 | AFFILIATION_REVIEW | Working PK | AFFILIATION_CODE, REVIEW_ACTION, REVIEWER, REVIEWED_AT, REASON | No nontrivial RHS | C01 / L1 |
| T24 | PLACEMENT | PK | PLACEMENT_CODE | VALID_FROM, ENDS_AT, AFFILIATION_CODE, UNIT_CODE | C01 |
| T25 | SESSION | PK | SESSION_CODE | STARTS_AT, ENDS_AT, MODE, SLOT_DURATION, DOCTOR_CODE, PRACTICE_CODE, PLACEMENT_CODE | C01 |
| T26 | SLOT | PK | SLOT_CODE | STARTS_AT, ENDS_AT, SESSION_CODE | C01 |
| T27 | APPOINTMENT | PK | BOOKING_REFERENCE | CONFIRMED_AT, OUTCOME, ARRIVAL_TIME, QUOTED_FEE, CURRENCY, BOOKER_CODE, PATIENT_CODE, SLOT_CODE, CHECKIN_STAFF_CODE | C01 |
| T28 | CHANGE | PK | REQUEST_CODE | ACTION, REASON, REQUESTED_AT, DECISION, DECIDED_AT, RESPONSE, RESPONDED_AT, DECIDED_BY, REQUESTER_CODE, ORIGINAL_REFERENCE, REPLACEMENT_REFERENCE, RESPONDER_CODE | C01 |
| T29 | CHANGE_SLOT | PK | REQUEST_CODE, SLOT_CODE | No nontrivial RHS | C01 |
| T30 | REGISTRATION | PK | REGISTRATION_CODE | LOCAL_REFERENCE, REGISTERED_AT, PATIENT_CODE, HOSPITAL_CODE | C01 |
| T31 | CONSULTATION | PK | VISIT_CODE | STARTED_AT, COMPLETED_AT, COMPLAINT, OBSERVATIONS, PLAN, FOLLOW_UP, RELEASE_STATE, BOOKING_REFERENCE, TREATING_DOCTOR_CODE | C01 |
| T31 | CONSULTATION | AK | BOOKING_REFERENCE | VISIT_CODE, STARTED_AT, COMPLETED_AT, COMPLAINT, OBSERVATIONS, PLAN, FOLLOW_UP, RELEASE_STATE, TREATING_DOCTOR_CODE | C03 |
| T32 | CONSULTATION_SYMPTOM | PK | VISIT_CODE, SYMPTOM | No nontrivial RHS | C01 |
| T33 | CONSULTATION_AMENDMENT | Working PK | VISIT_CODE, CORRECTION, AUTHOR, AMENDED_AT, PRIOR_VERSION | No nontrivial RHS | C01 / L1 |
| T34 | DIAGNOSIS | PK | FINDING_CODE | DESCRIPTION, RECORDED_AT, VISIT_CODE | C01 |
| T35 | PAYMENT | PK | RECEIPT_REFERENCE | AMOUNT, CURRENCY, RECEIVED_AT, METHOD, BOOKING_REFERENCE | C01 |
| T36 | PRESCRIPTION | PK | PRESCRIPTION_CODE | ISSUED_AT, RELEASE_STATE, VISIT_CODE | C01 |
| T37 | RX_LINE | PK | PRESCRIPTION_CODE, LINE_NUMBER | MEDICINE_NAME, DOSE, FREQUENCY, DURATION | C01 |
| T38 | TEST_ORDER | PK | ORDER_CODE | TEST_NAME, REQUESTED_AT, ORDER_STATE, VISIT_CODE | C01 |
| T39 | REPORT | PK | REPORT_CODE | SOURCE, RESULT, RECEIVED_AT, REVIEWED_AT, RELEASED_AT, ORDER_CODE | C01 |
| T40 | ADMISSION | PK | STAY_REFERENCE | ADMITTED_AT, DISCHARGED_AT, PATIENT_CODE, BRANCH_CODE, DISCHARGE_DOCTOR_CODE | C01 |
| T41 | WARD | PK | WARD_CODE | TITLE, WARD_TYPE, BRANCH_CODE | C01 |
| T42 | BED | PK | WARD_CODE, BED_NUMBER | No nontrivial RHS | C01 |
| T43 | OCCUPANCY | PK | MOVEMENT_CODE | ENTERED_AT, EXITED_AT, STAY_REFERENCE, WARD_CODE, BED_NUMBER, RESPONSIBLE_DOCTOR_CODE | C01 |
| T43 | OCCUPANCY | Derived | STAY_REFERENCE, ENTERED_AT | MOVEMENT_CODE, EXITED_AT, WARD_CODE, BED_NUMBER, RESPONSIBLE_DOCTOR_CODE | C34–35 |
| T43 | OCCUPANCY | Derived | WARD_CODE, BED_NUMBER, ENTERED_AT | MOVEMENT_CODE, EXITED_AT, STAY_REFERENCE, RESPONSIBLE_DOCTOR_CODE | C34–35 |

## Selected interpretations

| Relation | Meaning |
|---|---|
| T02 • ACCOUNT | LOGIN and ACCOUNT_CODE each determine the whole account. PERSON_CODE alone can identify several logins with different purposes. |
| T07, T03, T19 • Profiles | PERSON_CODE is the inherited key inside each subtype. It does not require a corresponding row in every other subtype. STAFF_NUMBER also determines the staff identity. |
| T09 and T29 • Bridges | Doctor plus specialty and request plus slot identify pairs. Neither side chooses exactly one value on the other side. |
| T27 • APPOINTMENT | BOOKING_REFERENCE determines BOOKER_CODE and PATIENT_CODE separately. A person may book for several patients and a patient may use different authorised bookers. |
| T31 • CONSULTATION | BOOKING_REFERENCE is mandatory and unique among consultations. It determines VISIT_CODE and through it every encounter attribute. An unfulfilled booking may have no consultation. |
| T35 • PAYMENT | RECEIPT_REFERENCE determines the amount and booking. One reservation can have several receipts. Amount collected cannot be read from the quoted fee. |
| T37 • RX_LINE | PRESCRIPTION_CODE together with LINE_NUMBER determines medicine, dose, frequency and duration. Neither column alone identifies the instructions. |
| T42 • BED | WARD_CODE and BED_NUMBER together identify a bed. The relation has no additional attributes. Availability depends on occupancy at a chosen instant. |
| T43 • OCCUPANCY | MOVEMENT_CODE remains the selected key. Two other determinants follow from uninterrupted stays and exclusive bed use. They are proved below. |
