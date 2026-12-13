# SWCare · Column mapping for review

See [domain decisions](README.md) for units, limits and comparison assumptions. Each FK component points to its corresponding target column.

### T01 · PERSON

Primary key (PERSON_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PERSON_CODE | VARCHAR(64) | No | Identifier | — |
| GIVEN_NAME | VARCHAR(255) | No | Label | — |
| FAMILY_NAME | VARCHAR(255) | No | Label | — |
| CONTACT_EMAIL | VARCHAR(320) | Yes | Email | — |
| CONTACT_PHONE | VARCHAR(40) | Yes | Phone | — |
| STREET | VARCHAR(512) | Yes | Street | — |
| CITY | VARCHAR(255) | Yes | Label | — |
| POSTAL_DETAILS | VARCHAR(255) | Yes | Label | — |

### T02 · ACCOUNT

Primary key (ACCOUNT_CODE) · Alternate (LOGIN)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| ACCOUNT_CODE | VARCHAR(64) | No | Identifier | — |
| LOGIN | VARCHAR(320) | No | Login | — |
| CREDENTIAL_PROOF | VARBINARY(512) | No | Credential | — |
| LOGIN_PURPOSE | VARCHAR(100) | No | Category | — |
| ACCOUNT_STATE | VARCHAR(100) | No | Category | — |
| PERSON_CODE | VARCHAR(64) | No | Identifier | F01 PERSON.PERSON_CODE |

### T03 · PATIENT

Primary key (PERSON_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PERSON_CODE | VARCHAR(64) | No | Identifier | F02 PERSON.PERSON_CODE |
| BIRTH_DATE | DATE | No | Birth | — |
| GENDER | VARCHAR(100) | Yes | Category | — |

### T04 · GRANT

Primary key (GRANT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| GRANT_CODE | VARCHAR(64) | No | Identifier | — |
| RELATIONSHIP | VARCHAR(100) | No | Category | — |
| AUTHORITY_BASIS | TEXT | No | Narrative | — |
| VERIFIED_AT | DATETIME(6) | Yes | Instant | — |
| CAN_BOOK | BOOLEAN | No | Flag | — |
| CAN_READ | BOOLEAN | No | Flag | — |
| CAN_MANAGE | BOOLEAN | No | Flag | — |
| VALID_FROM | DATETIME(6) | No | Instant | — |
| ENDS_AT | DATETIME(6) | Yes | Instant | — |
| DELEGATE_CODE | VARCHAR(64) | No | Identifier | F03 PERSON.PERSON_CODE |
| PATIENT_CODE | VARCHAR(64) | No | Identifier | F04 PATIENT.PERSON_CODE |

### T05 · HEALTH_ITEM

Primary key (ITEM_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| ITEM_CODE | VARCHAR(64) | No | Identifier | — |
| CATEGORY | VARCHAR(100) | No | Category | — |
| DESCRIPTION | TEXT | No | Narrative | — |
| RECORDED_AT | DATETIME(6) | No | Instant | — |
| SOURCE | VARCHAR(255) | No | Label | — |
| VERIFICATION | VARCHAR(100) | No | Category | — |
| PATIENT_CODE | VARCHAR(64) | No | Identifier | F05 PATIENT.PERSON_CODE |
| SUBMITTER_CODE | VARCHAR(64) | Yes | Identifier | F06 PERSON.PERSON_CODE |

### T06 · NOTICE

Primary key (NOTICE_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| NOTICE_CODE | VARCHAR(64) | No | Identifier | — |
| EVENT_KIND | VARCHAR(100) | No | Category | — |
| DUE_AT | DATETIME(6) | No | Instant | — |
| READ_AT | DATETIME(6) | Yes | Instant | — |
| MESSAGE | TEXT | No | Narrative | — |
| RECIPIENT_CODE | VARCHAR(64) | No | Identifier | F07 PERSON.PERSON_CODE |
| BOOKING_REFERENCE | VARCHAR(64) | Yes | Identifier | F08 APPOINTMENT.BOOKING_REFERENCE |
| AFFILIATION_CODE | VARCHAR(64) | Yes | Identifier | F09 AFFILIATION.AFFILIATION_CODE |

### T07 · DOCTOR

Primary key (PERSON_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PERSON_CODE | VARCHAR(64) | No | Identifier | F10 PERSON.PERSON_CODE |
| PROFESSIONAL_NAME | VARCHAR(255) | No | Label | — |
| EXPERIENCE | VARCHAR(255) | No | Label | — |
| PROFESSIONAL_PHONE | VARCHAR(40) | No | Phone | — |
| PROFESSIONAL_EMAIL | VARCHAR(320) | No | Email | — |

### T08 · SPECIALTY

Primary key (SPECIALTY_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| SPECIALTY_CODE | VARCHAR(64) | No | Identifier | — |
| TITLE | VARCHAR(255) | No | Label | — |

### T09 · DOCTOR_SPECIALTY

Primary key (DOCTOR_CODE, SPECIALTY_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| DOCTOR_CODE | VARCHAR(64) | No | Identifier | F11 DOCTOR.PERSON_CODE |
| SPECIALTY_CODE | VARCHAR(64) | No | Identifier | F12 SPECIALTY.SPECIALTY_CODE |

### T10 · DOCTOR_QUALIFICATION

Primary key (PERSON_CODE, QUALIFICATION)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PERSON_CODE | VARCHAR(64) | No | Identifier | F13 DOCTOR.PERSON_CODE |
| QUALIFICATION | VARCHAR(255) | No | Label | — |

### T11 · PRACTICE

Primary key (PRACTICE_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PRACTICE_CODE | VARCHAR(64) | No | Identifier | — |
| TITLE | VARCHAR(255) | No | Label | — |
| STREET | VARCHAR(512) | Yes | Street | — |
| CITY | VARCHAR(255) | Yes | Label | — |
| POSTAL_DETAILS | VARCHAR(255) | Yes | Label | — |
| DOCTOR_CODE | VARCHAR(64) | No | Identifier | F14 DOCTOR.PERSON_CODE |

### T12 · BLOCK

Primary key (BLOCK_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| BLOCK_CODE | VARCHAR(64) | No | Identifier | — |
| STARTS_AT | DATETIME(6) | No | Instant | — |
| ENDS_AT | DATETIME(6) | No | Instant | — |
| REASON | TEXT | No | Narrative | — |
| RECORDED_BY | VARCHAR(64) | No | Identifier | F67 PERSON.PERSON_CODE |
| DOCTOR_CODE | VARCHAR(64) | No | Identifier | F15 DOCTOR.PERSON_CODE |

### T13 · HOSPITAL

Primary key (HOSPITAL_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | — |
| TITLE | VARCHAR(255) | No | Label | — |
| OFFICIAL_EMAIL | VARCHAR(320) | No | Email | — |
| CONTACT_EMAIL | VARCHAR(320) | No | Email | — |
| CONTACT_PHONE | VARCHAR(40) | No | Phone | — |
| STREET | VARCHAR(512) | No | Street | — |
| CITY | VARCHAR(255) | No | Label | — |
| POSTAL_DETAILS | VARCHAR(255) | No | Label | — |
| REGISTRATION_DETAILS | TEXT | No | Narrative | — |
| STATE | VARCHAR(100) | No | Category | — |

### T14 · HOSPITAL_PREFERENCE

Primary key (HOSPITAL_CODE, PREFERENCE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F16 HOSPITAL.HOSPITAL_CODE |
| PREFERENCE | VARCHAR(255) | No | Label | — |

### T15 · HOSPITAL_SETTING_HISTORY

Primary key (SETTING_EVENT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| SETTING_EVENT_CODE | VARCHAR(64) | No | Identifier | — |
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F17 HOSPITAL.HOSPITAL_CODE |
| CHANGED_PREFERENCE | VARCHAR(255) | No | Label | — |
| EDITOR | VARCHAR(64) | No | Identifier | F68 PERSON.PERSON_CODE |
| CHANGED_AT | DATETIME(6) | No | Instant | — |

### T16 · BRANCH

Primary key (BRANCH_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| BRANCH_CODE | VARCHAR(64) | No | Identifier | — |
| TITLE | VARCHAR(255) | No | Label | — |
| STREET | VARCHAR(512) | No | Street | — |
| CITY | VARCHAR(255) | No | Label | — |
| POSTAL_DETAILS | VARCHAR(255) | No | Label | — |
| CONTACT_EMAIL | VARCHAR(320) | No | Email | — |
| CONTACT_PHONE | VARCHAR(40) | No | Phone | — |
| STATE | VARCHAR(100) | No | Category | — |
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F18 HOSPITAL.HOSPITAL_CODE |

### T17 · DEPARTMENT

Primary key (DEPARTMENT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| DEPARTMENT_CODE | VARCHAR(64) | No | Identifier | — |
| TITLE | VARCHAR(255) | No | Label | — |
| DESCRIPTION | TEXT | Yes | Narrative | — |
| STATE | VARCHAR(100) | No | Category | — |
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F19 HOSPITAL.HOSPITAL_CODE |

### T18 · UNIT

Primary key (UNIT_CODE) · Alternate (DEPARTMENT_CODE, BRANCH_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| UNIT_CODE | VARCHAR(64) | No | Identifier | — |
| SERVICE_STATE | VARCHAR(100) | No | Category | — |
| DEPARTMENT_CODE | VARCHAR(64) | No | Identifier | F20 DEPARTMENT.DEPARTMENT_CODE |
| BRANCH_CODE | VARCHAR(64) | No | Identifier | F21 BRANCH.BRANCH_CODE |

### T19 · STAFF

Primary key (PERSON_CODE) · Alternate (STAFF_NUMBER)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PERSON_CODE | VARCHAR(64) | No | Identifier | F22 PERSON.PERSON_CODE |
| STAFF_NUMBER | VARCHAR(64) | No | Identifier | — |
| WORK_PHONE | VARCHAR(40) | No | Phone | — |
| WORK_EMAIL | VARCHAR(320) | No | Email | — |

### T20 · STAFF_DUTY

Primary key (DUTY_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| DUTY_CODE | VARCHAR(64) | No | Identifier | — |
| ROLE | VARCHAR(100) | No | Category | — |
| VALID_FROM | DATETIME(6) | No | Instant | — |
| ENDS_AT | DATETIME(6) | Yes | Instant | — |
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F23 HOSPITAL.HOSPITAL_CODE |
| STAFF_CODE | VARCHAR(64) | No | Identifier | F24 STAFF.PERSON_CODE |
| BRANCH_CODE | VARCHAR(64) | Yes | Identifier | F25 BRANCH.BRANCH_CODE |

### T21 · DUTY_PERMISSION

Primary key (DUTY_CODE, PERMISSION)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| DUTY_CODE | VARCHAR(64) | No | Identifier | F26 STAFF_DUTY.DUTY_CODE |
| PERMISSION | VARCHAR(100) | No | Category | — |

### T22 · AFFILIATION

Primary key (AFFILIATION_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| AFFILIATION_CODE | VARCHAR(64) | No | Identifier | — |
| ARRANGEMENT | VARCHAR(255) | No | Label | — |
| REQUESTED_AT | DATETIME(6) | No | Instant | — |
| DECISION | VARCHAR(100) | No | Category | — |
| EFFECTIVE_FROM | DATETIME(6) | Yes | Instant | — |
| ENDS_AT | DATETIME(6) | Yes | Instant | — |
| DOCTOR_CODE | VARCHAR(64) | No | Identifier | F27 DOCTOR.PERSON_CODE |
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F28 HOSPITAL.HOSPITAL_CODE |
| REVIEWER_STAFF_CODE | VARCHAR(64) | Yes | Identifier | F29 STAFF.PERSON_CODE |

### T23 · AFFILIATION_REVIEW

Primary key (REVIEW_EVENT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| REVIEW_EVENT_CODE | VARCHAR(64) | No | Identifier | — |
| AFFILIATION_CODE | VARCHAR(64) | No | Identifier | F30 AFFILIATION.AFFILIATION_CODE |
| REVIEW_ACTION | VARCHAR(100) | No | Category | — |
| REVIEWER | VARCHAR(64) | No | Identifier | F69 PERSON.PERSON_CODE |
| REVIEWED_AT | DATETIME(6) | No | Instant | — |
| REASON | TEXT | Yes | Narrative | — |

### T24 · PLACEMENT

Primary key (PLACEMENT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PLACEMENT_CODE | VARCHAR(64) | No | Identifier | — |
| VALID_FROM | DATETIME(6) | No | Instant | — |
| ENDS_AT | DATETIME(6) | Yes | Instant | — |
| AFFILIATION_CODE | VARCHAR(64) | No | Identifier | F31 AFFILIATION.AFFILIATION_CODE |
| UNIT_CODE | VARCHAR(64) | No | Identifier | F32 UNIT.UNIT_CODE |

### T25 · SESSION

Primary key (SESSION_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| SESSION_CODE | VARCHAR(64) | No | Identifier | — |
| STARTS_AT | DATETIME(6) | No | Instant | — |
| ENDS_AT | DATETIME(6) | No | Instant | — |
| MODE | VARCHAR(100) | No | Category | — |
| SLOT_DURATION | BIGINT UNSIGNED | No | Elapsed microseconds | — |
| DOCTOR_CODE | VARCHAR(64) | No | Identifier | F33 DOCTOR.PERSON_CODE |
| PRACTICE_CODE | VARCHAR(64) | Yes | Identifier | F34 PRACTICE.PRACTICE_CODE |
| PLACEMENT_CODE | VARCHAR(64) | Yes | Identifier | F35 PLACEMENT.PLACEMENT_CODE |

### T26 · SLOT

Primary key (SLOT_CODE) · Alternate (SESSION_CODE, STARTS_AT) · Alternate (SESSION_CODE, ENDS_AT)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| SLOT_CODE | VARCHAR(64) | No | Identifier | — |
| STARTS_AT | DATETIME(6) | No | Instant | — |
| ENDS_AT | DATETIME(6) | No | Instant | — |
| SESSION_CODE | VARCHAR(64) | No | Identifier | F36 SESSION.SESSION_CODE |

### T27 · APPOINTMENT

Primary key (BOOKING_REFERENCE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| BOOKING_REFERENCE | VARCHAR(64) | No | Identifier | — |
| CONFIRMED_AT | DATETIME(6) | No | Instant | — |
| OUTCOME | VARCHAR(100) | No | Category | — |
| ARRIVAL_TIME | DATETIME(6) | Yes | Instant | — |
| QUOTED_FEE | DECIMAL(19,4) | Yes | Money | — |
| CURRENCY | VARCHAR(16) | Yes | Currency | — |
| BOOKER_CODE | VARCHAR(64) | No | Identifier | F37 PERSON.PERSON_CODE |
| PATIENT_CODE | VARCHAR(64) | No | Identifier | F38 PATIENT.PERSON_CODE |
| SLOT_CODE | VARCHAR(64) | No | Identifier | F39 SLOT.SLOT_CODE |
| CHECKIN_STAFF_CODE | VARCHAR(64) | Yes | Identifier | F40 STAFF.PERSON_CODE |

### T28 · CHANGE

Primary key (REQUEST_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| REQUEST_CODE | VARCHAR(64) | No | Identifier | — |
| ACTION | VARCHAR(100) | No | Category | — |
| REASON | TEXT | No | Narrative | — |
| REQUESTED_AT | DATETIME(6) | No | Instant | — |
| DECISION | VARCHAR(100) | No | Category | — |
| DECIDED_AT | DATETIME(6) | Yes | Instant | — |
| RESPONSE | VARCHAR(100) | Yes | Category | — |
| RESPONDED_AT | DATETIME(6) | Yes | Instant | — |
| DECIDED_BY | VARCHAR(64) | Yes | Identifier | F71 PERSON.PERSON_CODE |
| REQUESTER_CODE | VARCHAR(64) | No | Identifier | F41 PERSON.PERSON_CODE |
| ORIGINAL_REFERENCE | VARCHAR(64) | No | Identifier | F42 APPOINTMENT.BOOKING_REFERENCE |
| REPLACEMENT_REFERENCE | VARCHAR(64) | Yes | Identifier | F43 APPOINTMENT.BOOKING_REFERENCE |
| RESPONDER_CODE | VARCHAR(64) | Yes | Identifier | F44 PERSON.PERSON_CODE |

### T29 · CHANGE_SLOT

Primary key (REQUEST_CODE, SLOT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| REQUEST_CODE | VARCHAR(64) | No | Identifier | F45 CHANGE.REQUEST_CODE |
| SLOT_CODE | VARCHAR(64) | No | Identifier | F46 SLOT.SLOT_CODE |
| ACCEPTED_AT | DATETIME(6) | Yes | Instant | — |

### T30 · REGISTRATION

Primary key (REGISTRATION_CODE) · Alternate (HOSPITAL_CODE, LOCAL_REFERENCE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| REGISTRATION_CODE | VARCHAR(64) | No | Identifier | — |
| LOCAL_REFERENCE | VARCHAR(64) | No | Identifier | — |
| REGISTERED_AT | DATETIME(6) | No | Instant | — |
| PATIENT_CODE | VARCHAR(64) | No | Identifier | F47 PATIENT.PERSON_CODE |
| HOSPITAL_CODE | VARCHAR(64) | No | Identifier | F48 HOSPITAL.HOSPITAL_CODE |

### T31 · CONSULTATION

Primary key (VISIT_CODE) · Alternate (BOOKING_REFERENCE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| VISIT_CODE | VARCHAR(64) | No | Identifier | — |
| STARTED_AT | DATETIME(6) | No | Instant | — |
| COMPLETED_AT | DATETIME(6) | Yes | Instant | — |
| COMPLAINT | TEXT | Yes | Narrative | — |
| OBSERVATIONS | TEXT | Yes | Narrative | — |
| PLAN | TEXT | Yes | Narrative | — |
| FOLLOW_UP | TEXT | Yes | Narrative | — |
| RELEASE_STATE | VARCHAR(100) | No | Category | — |
| BOOKING_REFERENCE | VARCHAR(64) | No | Identifier | F49 APPOINTMENT.BOOKING_REFERENCE |
| TREATING_DOCTOR_CODE | VARCHAR(64) | No | Identifier | F50 DOCTOR.PERSON_CODE |

### T32 · CONSULTATION_SYMPTOM

Primary key (VISIT_CODE, SYMPTOM)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| VISIT_CODE | VARCHAR(64) | No | Identifier | F51 CONSULTATION.VISIT_CODE |
| SYMPTOM | VARCHAR(255) | No | Label | — |

### T33 · CONSULTATION_AMENDMENT

Primary key (AMENDMENT_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| AMENDMENT_CODE | VARCHAR(64) | No | Identifier | — |
| VISIT_CODE | VARCHAR(64) | No | Identifier | F52 CONSULTATION.VISIT_CODE |
| CORRECTION | TEXT | No | Narrative | — |
| AUTHOR | VARCHAR(64) | No | Identifier | F70 PERSON.PERSON_CODE |
| AMENDED_AT | DATETIME(6) | No | Instant | — |
| PRIOR_VERSION | TEXT | No | Narrative | — |

### T34 · DIAGNOSIS

Primary key (FINDING_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| FINDING_CODE | VARCHAR(64) | No | Identifier | — |
| DESCRIPTION | TEXT | No | Narrative | — |
| RECORDED_AT | DATETIME(6) | No | Instant | — |
| VISIT_CODE | VARCHAR(64) | No | Identifier | F53 CONSULTATION.VISIT_CODE |

### T35 · PAYMENT

Primary key (RECEIPT_REFERENCE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| RECEIPT_REFERENCE | VARCHAR(64) | No | Identifier | — |
| AMOUNT | DECIMAL(19,4) | No | Money | — |
| CURRENCY | VARCHAR(16) | No | Currency | — |
| RECEIVED_AT | DATETIME(6) | No | Instant | — |
| METHOD | VARCHAR(100) | No | Category | — |
| BOOKING_REFERENCE | VARCHAR(64) | No | Identifier | F54 APPOINTMENT.BOOKING_REFERENCE |

### T36 · PRESCRIPTION

Primary key (PRESCRIPTION_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PRESCRIPTION_CODE | VARCHAR(64) | No | Identifier | — |
| ISSUED_AT | DATETIME(6) | No | Instant | — |
| RELEASE_STATE | VARCHAR(100) | No | Category | — |
| VISIT_CODE | VARCHAR(64) | No | Identifier | F55 CONSULTATION.VISIT_CODE |

### T37 · RX_LINE

Primary key (PRESCRIPTION_CODE, LINE_NUMBER)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| PRESCRIPTION_CODE | VARCHAR(64) | No | Identifier | F56 PRESCRIPTION.PRESCRIPTION_CODE |
| LINE_NUMBER | INT UNSIGNED | No | Ordinal | — |
| MEDICINE_NAME | VARCHAR(255) | No | Label | — |
| DOSE | VARCHAR(255) | No | Label | — |
| FREQUENCY | VARCHAR(255) | No | Label | — |
| DURATION | VARCHAR(255) | No | Label | — |

### T38 · TEST_ORDER

Primary key (ORDER_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| ORDER_CODE | VARCHAR(64) | No | Identifier | — |
| TEST_NAME | VARCHAR(255) | No | Label | — |
| REQUESTED_AT | DATETIME(6) | No | Instant | — |
| ORDER_STATE | VARCHAR(100) | No | Category | — |
| VISIT_CODE | VARCHAR(64) | No | Identifier | F57 CONSULTATION.VISIT_CODE |

### T39 · REPORT

Primary key (REPORT_CODE) · Alternate (ORDER_CODE, VERSION_NUMBER)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| REPORT_CODE | VARCHAR(64) | No | Identifier | — |
| VERSION_NUMBER | INT UNSIGNED | No | Ordinal | — |
| IS_CURRENT_RELEASED | BOOLEAN | No | Flag | — |
| SOURCE | VARCHAR(255) | No | Label | — |
| RESULT | TEXT | No | Narrative | — |
| RECEIVED_AT | DATETIME(6) | No | Instant | — |
| REVIEWED_AT | DATETIME(6) | Yes | Instant | — |
| RELEASED_AT | DATETIME(6) | Yes | Instant | — |
| ORDER_CODE | VARCHAR(64) | No | Identifier | F58 TEST_ORDER.ORDER_CODE |

### T40 · ADMISSION

Primary key (STAY_REFERENCE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| STAY_REFERENCE | VARCHAR(64) | No | Identifier | — |
| ADMITTED_AT | DATETIME(0) | No | Bed timeline | — |
| DISCHARGED_AT | DATETIME(0) | Yes | Bed timeline | — |
| PATIENT_CODE | VARCHAR(64) | No | Identifier | F59 PATIENT.PERSON_CODE |
| BRANCH_CODE | VARCHAR(64) | No | Identifier | F60 BRANCH.BRANCH_CODE |
| DISCHARGE_DOCTOR_CODE | VARCHAR(64) | Yes | Identifier | F61 DOCTOR.PERSON_CODE |

### T41 · WARD

Primary key (WARD_CODE)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| WARD_CODE | VARCHAR(64) | No | Identifier | — |
| TITLE | VARCHAR(255) | No | Label | — |
| WARD_TYPE | VARCHAR(100) | No | Category | — |
| BRANCH_CODE | VARCHAR(64) | No | Identifier | F62 BRANCH.BRANCH_CODE |

### T42 · BED

Primary key (WARD_CODE, BED_NUMBER)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| WARD_CODE | VARCHAR(64) | No | Identifier | F63 WARD.WARD_CODE |
| BED_NUMBER | VARCHAR(64) | No | Identifier | — |

### T43 · OCCUPANCY

Primary key (MOVEMENT_CODE) · Temporal (STAY_REFERENCE, ENTERED_AT) · Temporal (WARD_CODE, BED_NUMBER, ENTERED_AT)

| Attribute | Proposed type | Nullable | Domain | FK target |
|---|---|---|---|---|
| MOVEMENT_CODE | VARCHAR(64) | No | Identifier | — |
| ENTERED_AT | DATETIME(0) | No | Bed timeline | — |
| EXITED_AT | DATETIME(0) | Yes | Bed timeline | — |
| STAY_REFERENCE | VARCHAR(64) | No | Identifier | F64 ADMISSION.STAY_REFERENCE |
| WARD_CODE | VARCHAR(64) | No | Identifier | F65 BED.WARD_CODE |
| BED_NUMBER | VARCHAR(64) | No | Identifier | F65 BED.BED_NUMBER |
| RESPONSIBLE_DOCTOR_CODE | VARCHAR(64) | No | Identifier | F66 DOCTOR.PERSON_CODE |
