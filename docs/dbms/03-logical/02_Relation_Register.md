# 02 Relation register

PK = primary key. All PK parts together identify one row. AK = additional candidate key. U = unique only when supplied. ? = nullable. Every other attribute is required. Matching F numbers denote one reference, including the two parts of the reference to BED. T numbers locate relations in the drawing. Labels are logical names, independent of a particular DBMS. Candidate keys are listed with the primary first. CHANGE.REPLACEMENT_REFERENCE is conditionally unique. At most one offer per request may be accepted, and at most one current report per order is marked. These are filtered constraints, not candidate keys. The detailed signatures follow the register.

| Relation | Origin | Purpose | Candidate keys | Nullable fields | Foreign keys |
|---|---|---|---|---|---|
| PERSON | Strong | One human across contexts. Keeps booker identity independent of treatment. | (PERSON_CODE) | CONTACT_EMAIL, CONTACT_PHONE, STREET, CITY, POSTAL_DETAILS | None |
| ACCOUNT | Strong | A sign-in identity. Can be disabled without deleting the human. | (ACCOUNT_CODE) / (LOGIN) | None | F01 |
| PATIENT | Subtype | Recipient of care. Retains visits without needing the booker’s login. | (PERSON_CODE) | GENDER | F02 |
| GRANT | Associative | Authority for one person over a named patient. Rights change independently of kinship. | (GRANT_CODE) | VERIFIED_AT, ENDS_AT | F03, F04 |
| HEALTH_ITEM | Strong | Longitudinal condition, allergy or reported medicine. Its source and verification outlast a visit. | (ITEM_CODE) | SUBMITTER_CODE | F05, F06 |
| NOTICE | Strong | One recipient’s event alert. Its read state is independent of the triggering action. | (NOTICE_CODE) | READ_AT, BOOKING_REFERENCE, AFFILIATION_CODE | F07, F08, F09 |
| DOCTOR | Subtype | Practitioner with professional identity. The same human may receive care separately. | (PERSON_CODE) | None | F10 |
| SPECIALTY | Strong | Shared clinical discipline. Search across doctors independently of hospital units. | (SPECIALTY_CODE) | None | None |
| DOCTOR_SPECIALTY | Bridge | Doctor practises Specialty. One row per distinct pair. | (DOCTOR_CODE, SPECIALTY_CODE) | None | F11, F12 |
| DOCTOR_QUALIFICATION | Collection | One occurrence of qualifications for Doctor. | (PERSON_CODE, QUALIFICATION) | None | F13 |
| PRACTICE | Strong | An independent service setting. Its address is reused across sessions. | (PRACTICE_CODE) | STREET, CITY, POSTAL_DETAILS | F14 |
| BLOCK | Strong | A doctor’s unavailable interval. It may affect several settings at once. | (BLOCK_CODE) | None | F15, F67 |
| HOSPITAL | Strong | Registered organisation controlling multiple sites. Distinct from employee accounts. | (HOSPITAL_CODE) | None | None |
| HOSPITAL_PREFERENCE | Collection | One occurrence of preferences for Hospital. | (HOSPITAL_CODE, PREFERENCE) | None | F16 |
| HOSPITAL_SETTING_HISTORY | Collection | One individually identified setting-change event for Hospital. | (SETTING_EVENT_CODE) | None | F17, F68 |
| BRANCH | Strong | A physical hospital site. Its own contact details and history persist after deactivation. | (BRANCH_CODE) | None | F18 |
| DEPARTMENT | Strong | Hospital service group. It can operate at different branches. | (DEPARTMENT_CODE) | DESCRIPTION | F19 |
| UNIT | Associative | One department’s service at a branch. The department-branch pair is unique. | (UNIT_CODE) / (DEPARTMENT_CODE, BRANCH_CODE) | None | F20, F21 |
| STAFF | Subtype | An individual hospital worker. Permissions follow assignments rather than identity alone. | (PERSON_CODE) / (STAFF_NUMBER) | None | F22 |
| STAFF_DUTY | Associative | A worker’s scoped responsibility. End dates protect records when access changes. | (DUTY_CODE) | ENDS_AT, BRANCH_CODE | F23, F24, F25 |
| DUTY_PERMISSION | Collection | One occurrence of permissions for Staff Duty. | (DUTY_CODE, PERMISSION) | None | F26 |
| AFFILIATION | Associative | One requested or approved working arrangement. Its term and review survive later employment. | (AFFILIATION_CODE) | EFFECTIVE_FROM, ENDS_AT, REVIEWER_STAFF_CODE | F27, F28, F29 |
| AFFILIATION_REVIEW | Collection | One individually identified affiliation-review event. Reason is optional. | (REVIEW_EVENT_CODE) | REASON | F30, F69 |
| PLACEMENT | Associative | Dated assignment of an approved practitioner to a branch service. Supports transfers between sites. | (PLACEMENT_CODE) | ENDS_AT | F31, F32 |
| SESSION | Strong | A dated working interval offered by a doctor. Several may occur each day. | (SESSION_CODE) | PRACTICE_CODE, PLACEMENT_CODE | F33, F34, F35 |
| SLOT | Strong | A reservable interval. Session and start identify one slot; cancelled bookings retain history. | (SLOT_CODE) / (SESSION_CODE, STARTS_AT) / (SESSION_CODE, ENDS_AT) | None | F36 |
| APPOINTMENT | Strong | A reservation for one patient made by a booker. Its reference survives later changes. | (BOOKING_REFERENCE) | ARRIVAL_TIME, QUOTED_FEE, CURRENCY, CHECKIN_STAFF_CODE | F37, F38, F39, F40 |
| CHANGE | Associative | A request linked to its original booking. It may fail or lead to a replacement. | (REQUEST_CODE) | DECIDED_AT, RESPONSE, RESPONDED_AT, DECIDED_BY, REPLACEMENT_REFERENCE, RESPONDER_CODE | F41, F42, F43, F44, F71 |
| CHANGE_SLOT | Bridge | Change offers Slot. One row per pair; an optional acceptance timestamp records the selected offer. | (REQUEST_CODE, SLOT_CODE) | ACCEPTED_AT | F45, F46 |
| REGISTRATION | Associative | Patient enrolment at a hospital. The hospital-local reference is unique. | (REGISTRATION_CODE) / (HOSPITAL_CODE, LOCAL_REFERENCE) | None | F47, F48 |
| CONSULTATION | Strong | One care encounter. It has its own clinical lifecycle beyond confirmation. | (VISIT_CODE) / (BOOKING_REFERENCE) | COMPLETED_AT, COMPLAINT, OBSERVATIONS, PLAN, FOLLOW_UP | F49, F50 |
| CONSULTATION_SYMPTOM | Collection | One occurrence of symptoms for Consultation. | (VISIT_CODE, SYMPTOM) | None | F51 |
| CONSULTATION_AMENDMENT | Collection | One individually identified consultation-amendment event. | (AMENDMENT_CODE) | None | F52, F70 |
| DIAGNOSIS | Strong | A dated clinical finding. Several findings may be recorded in one visit. | (FINDING_CODE) | None | F53 |
| PAYMENT | Strong | A recorded receipt against an appointment. Its date and amount differ from service value. | (RECEIPT_REFERENCE) | None | F54 |
| PRESCRIPTION | Strong | Doctor-issued set of instructions. May have multiple medicines and separate issue dates. | (PRESCRIPTION_CODE) | None | F55 |
| RX_LINE | Weak | A medicine instruction local to one prescription. The same number recurs on other orders. | (PRESCRIPTION_CODE, LINE_NUMBER) | None | F56 |
| TEST_ORDER | Strong | Request for one diagnostic test. An outstanding order has no report yet. | (ORDER_CODE) | None | F57 |
| REPORT | Strong | An external result version. Per-order versions are numbered and one released result can be marked current. | (REPORT_CODE) / (ORDER_CODE, VERSION_NUMBER) | REVIEWED_AT, RELEASED_AT | F58 |
| ADMISSION | Strong | One hospital stay. Readmission creates a new stay, while transfers do not. | (STAY_REFERENCE) | DISCHARGED_AT, DISCHARGE_DOCTOR_CODE | F59, F60, F61 |
| WARD | Strong | Named care area belonging to a site. ICU is one ward category. | (WARD_CODE) | None | F62 |
| BED | Weak | Numbered capacity within one ward. A number can recur in other wards. | (WARD_CODE, BED_NUMBER) | None | F63 |
| OCCUPANCY | Associative | Time-bounded bed use within a stay. Adjacent assignments preserve transfer history. | (MOVEMENT_CODE) / (STAY_REFERENCE, ENTERED_AT) / (WARD_CODE, BED_NUMBER, ENTERED_AT) | EXITED_AT | F64, F65, F66 |

## Identity and access

### T01 • PERSON

One human across contexts. Keeps booker identity independent of treatment.

```text
PERSON(
    PERSON_CODE [PK],
    GIVEN_NAME,
    FAMILY_NAME,
    CONTACT_EMAIL [?],
    CONTACT_PHONE [?],
    STREET [?],
    CITY [?],
    POSTAL_DETAILS [?]
)
```

- Candidate keys: (PERSON_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Person • R01, R02, R04, R27, R30, R51, R54 • FR-01, FR-02, FR-03, FR-05, FR-07, FR-09, FR-11, FR-12, FR-13, FR-18, FR-24, FR-31 • A01, A10, U1, U3, U4

### T02 • ACCOUNT

A sign-in identity. Can be disabled without deleting the human.

```text
ACCOUNT(
    ACCOUNT_CODE [PK],
    LOGIN [AK],
    CREDENTIAL_PROOF,
    LOGIN_PURPOSE,
    ACCOUNT_STATE,
    PERSON_CODE [FK F01]
)
```

- Candidate keys: (ACCOUNT_CODE) / (LOGIN)
- Alternate keys: LOGIN
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Account • R01 • FR-01, FR-13, FR-31 • A01, A10
- F01 (PERSON_CODE) → PERSON (PERSON_CODE) · R01

### T03 • PATIENT

Recipient of care. Retains visits without needing the booker’s login.

```text
PATIENT(
    PERSON_CODE [PK FK F02],
    BIRTH_DATE,
    GENDER [?]
)
```

- Candidate keys: (PERSON_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Patient • R05, R06, R07, R28, R42, I01 • FR-02, FR-03, FR-04, FR-05, FR-07, FR-10, FR-11, FR-19, FR-32, FR-38 • A01, A02, A05, A09, U1, U4
- F02 (PERSON_CODE) → PERSON (PERSON_CODE) · I01

### T04 • GRANT

Authority for one person over a named patient. Rights change independently of kinship.

```text
GRANT(
    GRANT_CODE [PK],
    RELATIONSHIP,
    AUTHORITY_BASIS,
    VERIFIED_AT [?],
    CAN_BOOK,
    CAN_READ,
    CAN_MANAGE,
    VALID_FROM,
    ENDS_AT [?],
    DELEGATE_CODE [FK F03],
    PATIENT_CODE [FK F04]
)
```

- Candidate keys: (GRANT_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Grant • R04, R05 • FR-03, FR-04, FR-05 • A02, U1
- F03 (DELEGATE_CODE) → PERSON (PERSON_CODE) · R04
- F04 (PATIENT_CODE) → PATIENT (PERSON_CODE) · R05

### T05 • HEALTH_ITEM

Longitudinal condition, allergy or reported medicine. Its source and verification outlast a visit.

```text
HEALTH_ITEM(
    ITEM_CODE [PK],
    CATEGORY,
    DESCRIPTION,
    RECORDED_AT,
    SOURCE,
    VERIFICATION,
    PATIENT_CODE [FK F05],
    SUBMITTER_CODE [FK F06 ?]
)
```

- Candidate keys: (ITEM_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Health Item • R06, R54 • FR-11, FR-19 • U4
- F05 (PATIENT_CODE) → PATIENT (PERSON_CODE) · R06
- F06 (SUBMITTER_CODE) → PERSON (PERSON_CODE) · R54

### T06 • NOTICE

One recipient’s event alert. Its read state is independent of the triggering action.

```text
NOTICE(
    NOTICE_CODE [PK],
    EVENT_KIND,
    DUE_AT,
    READ_AT [?],
    MESSAGE,
    RECIPIENT_CODE [FK F07],
    BOOKING_REFERENCE [FK F08 ?],
    AFFILIATION_CODE [FK F09 ?]
)
```

- Candidate keys: (NOTICE_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Notice • R02, R03, R52 • FR-12, FR-18, FR-24 • A04, A10, U3
- F07 (RECIPIENT_CODE) → PERSON (PERSON_CODE) · R02
- F08 (BOOKING_REFERENCE) → APPOINTMENT (BOOKING_REFERENCE) · R03
- F09 (AFFILIATION_CODE) → AFFILIATION (AFFILIATION_CODE) · R52

## Doctors and credentials

### T07 • DOCTOR

Practitioner with professional identity. The same human may receive care separately.

```text
DOCTOR(
    PERSON_CODE [PK FK F10],
    PROFESSIONAL_NAME,
    EXPERIENCE,
    PROFESSIONAL_PHONE,
    PROFESSIONAL_EMAIL
)
```

- Candidate keys: (PERSON_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Doctor • R09, R11, R14, R19, R26, R35, R48, R49, I02 • FR-06, FR-13, FR-14, FR-15, FR-16, FR-20, FR-29, FR-38, FR-40, FR-41 • A03, A04, A06, A09, U4
- F10 (PERSON_CODE) → PERSON (PERSON_CODE) · I02

### T08 • SPECIALTY

Shared clinical discipline. Search across doctors independently of hospital units.

```text
SPECIALTY(
    SPECIALTY_CODE [PK],
    TITLE
)
```

- Candidate keys: (SPECIALTY_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Specialty • R19 • FR-06, FR-13 • A03

### T09 • DOCTOR_SPECIALTY

Doctor practises Specialty. One row per distinct pair.

```text
DOCTOR_SPECIALTY(
    DOCTOR_CODE [PK FK F11],
    SPECIALTY_CODE [PK FK F12]
)
```

- Candidate keys: (DOCTOR_CODE, SPECIALTY_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Doctor practises Specialty • R19 • FR-06, FR-13 • A03
- F11 (DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R19
- F12 (SPECIALTY_CODE) → SPECIALTY (SPECIALTY_CODE) · R19

### T10 • DOCTOR_QUALIFICATION

One occurrence of qualifications for Doctor.

```text
DOCTOR_QUALIFICATION(
    PERSON_CODE [PK FK F13],
    QUALIFICATION [PK]
)
```

- Candidate keys: (PERSON_CODE, QUALIFICATION)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Doctor / Qualifications • MV1 • FR-13, FR-14, FR-20 • A04
- F13 (PERSON_CODE) → DOCTOR (PERSON_CODE) · MV1

### T11 • PRACTICE

An independent service setting. Its address is reused across sessions.

```text
PRACTICE(
    PRACTICE_CODE [PK],
    TITLE,
    STREET [?],
    CITY [?],
    POSTAL_DETAILS [?],
    DOCTOR_CODE [FK F14]
)
```

- Candidate keys: (PRACTICE_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Practice • R11, R15 • FR-14, FR-15 • A04
- F14 (DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R11

### T12 • BLOCK

A doctor’s unavailable interval. It may affect several settings at once.

```text
BLOCK(
    BLOCK_CODE [PK],
    STARTS_AT,
    ENDS_AT,
    REASON,
    RECORDED_BY [FK F67],
    DOCTOR_CODE [FK F15]
)
```

- Candidate keys: (BLOCK_CODE)

## Hospitals and sites
- F15 (DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R26
- F67 (RECORDED_BY) → PERSON (PERSON_CODE) · L4

### T13 • HOSPITAL

Registered organisation controlling multiple sites. Distinct from employee accounts.

```text
HOSPITAL(
    HOSPITAL_CODE [PK],
    TITLE,
    OFFICIAL_EMAIL,
    CONTACT_EMAIL,
    CONTACT_PHONE,
    STREET,
    CITY,
    POSTAL_DETAILS,
    REGISTRATION_DETAILS,
    STATE
)
```

- Candidate keys: (HOSPITAL_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Hospital • R08, R10, R20, R21, R23 • FR-26, FR-27, FR-28, FR-29, FR-31, FR-32, FR-37 • A03, A04, A05

### T14 • HOSPITAL_PREFERENCE

One occurrence of preferences for Hospital.

```text
HOSPITAL_PREFERENCE(
    HOSPITAL_CODE [PK FK F16],
    PREFERENCE [PK]
)
```

- Candidate keys: (HOSPITAL_CODE, PREFERENCE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Hospital / Preferences • MV2 • FR-26, FR-37 • A03
- F16 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · MV2

### T15 • HOSPITAL_SETTING_HISTORY

One setting-change event for Hospital. Dedicated identity preserves repeated identical actions.

```text
HOSPITAL_SETTING_HISTORY(
    SETTING_EVENT_CODE [PK],
    HOSPITAL_CODE [FK F17],
    CHANGED_PREFERENCE,
    EDITOR [FK F68],
    CHANGED_AT
)
```

- Candidate keys: (SETTING_EVENT_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Hospital / Settings history • MV3 • FR-26, FR-37 • A03
- F17 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · MV3
- F68 (EDITOR) → PERSON (PERSON_CODE) · L4

### T16 • BRANCH

A physical hospital site. Its own contact details and history persist after deactivation.

```text
BRANCH(
    BRANCH_CODE [PK],
    TITLE,
    STREET,
    CITY,
    POSTAL_DETAILS,
    CONTACT_EMAIL,
    CONTACT_PHONE,
    STATE,
    HOSPITAL_CODE [FK F18]
)
```

- Candidate keys: (BRANCH_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Branch • R21, R22, R25, R43, R44 • FR-27, FR-28, FR-31, FR-38, FR-39 • A03, A05, A09
- F18 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · R21

### T17 • DEPARTMENT

Hospital service group. It can operate at different branches.

```text
DEPARTMENT(
    DEPARTMENT_CODE [PK],
    TITLE,
    DESCRIPTION [?],
    STATE,
    HOSPITAL_CODE [FK F19]
)
```

- Candidate keys: (DEPARTMENT_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Department • R18, R20 • FR-28 • A03
- F19 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · R20

### T18 • UNIT

One department’s service at a branch. It localises assignments and reporting.

```text
UNIT(
    UNIT_CODE [PK],
    SERVICE_STATE,
    DEPARTMENT_CODE [FK F20],
    BRANCH_CODE [FK F21]
)
```

- Candidate keys: (UNIT_CODE) / (DEPARTMENT_CODE, BRANCH_CODE)
- Alternate keys: (DEPARTMENT_CODE, BRANCH_CODE)
- Other uniqueness: The pair is unique across all stored Unit rows.
- Source: Unit • R13, R18, R22 • FR-28, FR-30, FR-33 • A03

## Staff and affiliations
- F20 (DEPARTMENT_CODE) → DEPARTMENT (DEPARTMENT_CODE) · R18
- F21 (BRANCH_CODE) → BRANCH (BRANCH_CODE) · R22

### T19 • STAFF

An individual hospital worker. Permissions follow assignments rather than identity alone.

```text
STAFF(
    PERSON_CODE [PK FK F22],
    STAFF_NUMBER [AK],
    WORK_PHONE,
    WORK_EMAIL
)
```

- Candidate keys: (PERSON_CODE) / (STAFF_NUMBER)
- Alternate keys: STAFF_NUMBER
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Staff • R24, R36, R53, I03 • FR-29, FR-31, FR-33 • A05
- F22 (PERSON_CODE) → PERSON (PERSON_CODE) · I03

### T20 • STAFF_DUTY

A worker’s scoped responsibility. End dates protect records when access changes.

```text
STAFF_DUTY(
    DUTY_CODE [PK],
    ROLE,
    VALID_FROM,
    ENDS_AT [?],
    HOSPITAL_CODE [FK F23],
    STAFF_CODE [FK F24],
    BRANCH_CODE [FK F25 ?]
)
```

- Candidate keys: (DUTY_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Staff Duty • R23, R24, R25 • FR-26, FR-31, FR-37 • A05
- F23 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · R23
- F24 (STAFF_CODE) → STAFF (PERSON_CODE) · R24
- F25 (BRANCH_CODE) → BRANCH (BRANCH_CODE) · R25

### T21 • DUTY_PERMISSION

One occurrence of permissions for Staff Duty.

```text
DUTY_PERMISSION(
    DUTY_CODE [PK FK F26],
    PERMISSION [PK]
)
```

- Candidate keys: (DUTY_CODE, PERMISSION)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Staff Duty / Permissions • MV5 • FR-26, FR-31, FR-37 • A05
- F26 (DUTY_CODE) → STAFF_DUTY (DUTY_CODE) · MV5

### T22 • AFFILIATION

One requested or approved working arrangement. Its term and review survive later employment.

```text
AFFILIATION(
    AFFILIATION_CODE [PK],
    ARRANGEMENT,
    REQUESTED_AT,
    DECISION,
    EFFECTIVE_FROM [?],
    ENDS_AT [?],
    DOCTOR_CODE [FK F27],
    HOSPITAL_CODE [FK F28],
    REVIEWER_STAFF_CODE [FK F29 ?]
)
```

- Candidate keys: (AFFILIATION_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Affiliation • R09, R10, R12, R52, R53 • FR-14, FR-24, FR-29, FR-30 • A04, A05, U2
- F27 (DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R09
- F28 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · R10
- F29 (REVIEWER_STAFF_CODE) → STAFF (PERSON_CODE) · R53

### T23 • AFFILIATION_REVIEW

One affiliation-review event. The reason is optional and the event has its own identifier.

```text
AFFILIATION_REVIEW(
    REVIEW_EVENT_CODE [PK],
    AFFILIATION_CODE [FK F30],
    REVIEW_ACTION,
    REVIEWER [FK F69],
    REVIEWED_AT,
    REASON [?]
)
```

- Candidate keys: (REVIEW_EVENT_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Affiliation / Review history • MV4 • FR-14, FR-29, FR-30 • A04, U2
- F30 (AFFILIATION_CODE) → AFFILIATION (AFFILIATION_CODE) · MV4
- F69 (REVIEWER) → PERSON (PERSON_CODE) · L4

### T24 • PLACEMENT

Dated assignment of an approved practitioner to a branch service. Supports transfers between sites.

```text
PLACEMENT(
    PLACEMENT_CODE [PK],
    VALID_FROM,
    ENDS_AT [?],
    AFFILIATION_CODE [FK F31],
    UNIT_CODE [FK F32]
)
```

- Candidate keys: (PLACEMENT_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Placement • R12, R13, R16 • FR-15, FR-28, FR-30 • A03, A04, U2
- F31 (AFFILIATION_CODE) → AFFILIATION (AFFILIATION_CODE) · R12
- F32 (UNIT_CODE) → UNIT (UNIT_CODE) · R13

## Appointments and changes

### T25 • SESSION

A dated working interval offered by a doctor. Only active sessions are subject to the no-overlap rule; historical sessions remain stored.

```text
SESSION(
    SESSION_CODE [PK],
    STARTS_AT,
    ENDS_AT,
    MODE,
    SLOT_DURATION,
    DOCTOR_CODE [FK F33],
    PRACTICE_CODE [FK F34 ?],
    PLACEMENT_CODE [FK F35 ?]
)
```

- Candidate keys: (SESSION_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Session • R14, R15, R16, R17 • FR-14, FR-15, FR-17, FR-30 • A04, A06
- F33 (DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R14
- F34 (PRACTICE_CODE) → PRACTICE (PRACTICE_CODE) · R15
- F35 (PLACEMENT_CODE) → PLACEMENT (PLACEMENT_CODE) · R16

### T26 • SLOT

A reservable interval. Retains identity across cancelled reservations. Its start is unique within its session and its duration matches the session duration.

```text
SLOT(
    SLOT_CODE [PK],
    STARTS_AT,
    ENDS_AT,
    SESSION_CODE [FK F36]
)
```

- Candidate keys: (SLOT_CODE) / (SESSION_CODE, STARTS_AT) / (SESSION_CODE, ENDS_AT)
- Alternate keys: (SESSION_CODE, STARTS_AT) / (SESSION_CODE, ENDS_AT)
- Other uniqueness: The composite key is enforced for all stored slots, including history. Each slot has the exact duration declared by its session.
- Source: Slot • R17, R29, R50 • FR-07, FR-09, FR-15, FR-16, FR-18 • A06, A08, U3
- F36 (SESSION_CODE) → SESSION (SESSION_CODE) · R17

### T27 • APPOINTMENT

A reservation for one patient made by a booker. Its reference survives later changes.

```text
APPOINTMENT(
    BOOKING_REFERENCE [PK],
    CONFIRMED_AT,
    OUTCOME,
    ARRIVAL_TIME [?],
    QUOTED_FEE [?],
    CURRENCY [?],
    BOOKER_CODE [FK F37],
    PATIENT_CODE [FK F38],
    SLOT_CODE [FK F39],
    CHECKIN_STAFF_CODE [FK F40 ?]
)
```

- Candidate keys: (BOOKING_REFERENCE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Appointment • R03, R27, R28, R29, R31, R32, R33, R34, R36 • FR-07, FR-08, FR-09, FR-12, FR-18, FR-20, FR-25, FR-33 • A01, A05, A06, A07, A08, U3, U5
- F37 (BOOKER_CODE) → PERSON (PERSON_CODE) · R27
- F38 (PATIENT_CODE) → PATIENT (PERSON_CODE) · R28
- F39 (SLOT_CODE) → SLOT (SLOT_CODE) · R29
- F40 (CHECKIN_STAFF_CODE) → STAFF (PERSON_CODE) · R36

### T28 • CHANGE

A request linked to its original booking. It stores one final response and may fail or lead to a replacement using an accepted offered slot.

```text
CHANGE(
    REQUEST_CODE [PK],
    ACTION,
    REASON,
    REQUESTED_AT,
    DECISION,
    DECIDED_AT [?],
    RESPONSE [?],
    RESPONDED_AT [?],
    DECIDED_BY [FK F71 ?],
    REQUESTER_CODE [FK F41],
    ORIGINAL_REFERENCE [FK F42],
    REPLACEMENT_REFERENCE [U FK F43 ?],
    RESPONDER_CODE [FK F44 ?]
)
```

- Candidate keys: (REQUEST_CODE)
- Alternate keys: None
- Other uniqueness: Replacement reference, when present. See C04 and C22. One final response is stored per request.
- F41 (REQUESTER_CODE) → PERSON (PERSON_CODE) · R30
- F42 (ORIGINAL_REFERENCE) → APPOINTMENT (BOOKING_REFERENCE) · R31
- F43 (REPLACEMENT_REFERENCE) → APPOINTMENT (BOOKING_REFERENCE) · R32
- F44 (RESPONDER_CODE) → PERSON (PERSON_CODE) · R51
- F71 (DECIDED_BY) → PERSON (PERSON_CODE) · L4

### T29 • CHANGE_SLOT

Change offers Slot. One row per distinct pair.

```text
CHANGE_SLOT(
    REQUEST_CODE [PK FK F45],
    SLOT_CODE [PK FK F46],
    ACCEPTED_AT [?]
)
```

- Candidate keys: (REQUEST_CODE, SLOT_CODE)
- Alternate keys: None
- Other uniqueness: At most one offer is accepted for a request. An accepted move must use that offered slot.
- Source: Change offers Slot • R50 • FR-09, FR-18 • U3
- F45 (REQUEST_CODE) → CHANGE (REQUEST_CODE) · R50
- F46 (SLOT_CODE) → SLOT (SLOT_CODE) · R50

### T30 • REGISTRATION

Patient enrolment at a hospital. It can precede any booked care.

```text
REGISTRATION(
    REGISTRATION_CODE [PK],
    LOCAL_REFERENCE,
    REGISTERED_AT,
    PATIENT_CODE [FK F47],
    HOSPITAL_CODE [FK F48]
)
```

- Candidate keys: (REGISTRATION_CODE) / (HOSPITAL_CODE, LOCAL_REFERENCE)
- Alternate keys: (HOSPITAL_CODE, LOCAL_REFERENCE)
- Other uniqueness: The local reference is unique within its hospital across all stored registrations.
- Source: Registration • R07, R08 • FR-32 • A05

## Consultations and fees
- F47 (PATIENT_CODE) → PATIENT (PERSON_CODE) · R07
- F48 (HOSPITAL_CODE) → HOSPITAL (HOSPITAL_CODE) · R08

### T31 • CONSULTATION

One care encounter. It has its own clinical lifecycle beyond confirmation.

```text
CONSULTATION(
    VISIT_CODE [PK],
    STARTED_AT,
    COMPLETED_AT [?],
    COMPLAINT [?],
    OBSERVATIONS [?],
    PLAN [?],
    FOLLOW_UP [?],
    RELEASE_STATE,
    BOOKING_REFERENCE [AK FK F49],
    TREATING_DOCTOR_CODE [FK F50]
)
```

- Candidate keys: (VISIT_CODE) / (BOOKING_REFERENCE)
- Alternate keys: BOOKING_REFERENCE
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Consultation • R34, R35, R37, R39, R40 • FR-19, FR-20, FR-21, FR-22 • A07, U4
- F49 (BOOKING_REFERENCE) → APPOINTMENT (BOOKING_REFERENCE) · R34
- F50 (TREATING_DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R35

### T32 • CONSULTATION_SYMPTOM

One occurrence of symptoms for Consultation.

```text
CONSULTATION_SYMPTOM(
    VISIT_CODE [PK FK F51],
    SYMPTOM [PK]
)
```

- Candidate keys: (VISIT_CODE, SYMPTOM)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Consultation / Symptoms • MV6 • FR-19, FR-20, FR-21 • A07, U4
- F51 (VISIT_CODE) → CONSULTATION (VISIT_CODE) · MV6

### T33 • CONSULTATION_AMENDMENT

One consultation-amendment event. Repeated identical corrections remain separately identifiable.

```text
CONSULTATION_AMENDMENT(
    AMENDMENT_CODE [PK],
    VISIT_CODE [FK F52],
    CORRECTION,
    AUTHOR [FK F70],
    AMENDED_AT,
    PRIOR_VERSION
)
```

- Candidate keys: (AMENDMENT_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Consultation / Amendments • MV7 • FR-19, FR-20, FR-21 • A07, U4
- F52 (VISIT_CODE) → CONSULTATION (VISIT_CODE) · MV7
- F70 (AUTHOR) → PERSON (PERSON_CODE) · L4

### T34 • DIAGNOSIS

A dated clinical finding. Several findings may be recorded in one visit.

```text
DIAGNOSIS(
    FINDING_CODE [PK],
    DESCRIPTION,
    RECORDED_AT,
    VISIT_CODE [FK F53]
)
```

- Candidate keys: (FINDING_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Diagnosis • R39 • FR-21 • U4
- F53 (VISIT_CODE) → CONSULTATION (VISIT_CODE) · R39

### T35 • PAYMENT

A recorded receipt against an appointment. Its date and amount differ from service value.

```text
PAYMENT(
    RECEIPT_REFERENCE [PK],
    AMOUNT,
    CURRENCY,
    RECEIVED_AT,
    METHOD,
    BOOKING_REFERENCE [FK F54]
)
```

- Candidate keys: (RECEIPT_REFERENCE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Payment • R33 • FR-25 • U5
- F54 (BOOKING_REFERENCE) → APPOINTMENT (BOOKING_REFERENCE) · R33

## Medication and diagnostics

### T36 • PRESCRIPTION

Doctor-issued set of instructions. May have multiple medicines and separate issue dates.

```text
PRESCRIPTION(
    PRESCRIPTION_CODE [PK],
    ISSUED_AT,
    RELEASE_STATE,
    VISIT_CODE [FK F55]
)
```

- Candidate keys: (PRESCRIPTION_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Prescription • R37, R38 • FR-22 • U4
- F55 (VISIT_CODE) → CONSULTATION (VISIT_CODE) · R37

### T37 • RX_LINE

A medicine instruction local to one prescription. The same number recurs on other orders.

```text
RX_LINE(
    PRESCRIPTION_CODE [PK FK F56],
    LINE_NUMBER [PK],
    MEDICINE_NAME,
    DOSE,
    FREQUENCY,
    DURATION
)
```

- Candidate keys: (PRESCRIPTION_CODE, LINE_NUMBER)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Rx Line • R38 • FR-22 • U4
- F56 (PRESCRIPTION_CODE) → PRESCRIPTION (PRESCRIPTION_CODE) · R38

### T38 • TEST_ORDER

Request for one diagnostic test. An outstanding order has no report yet.

```text
TEST_ORDER(
    ORDER_CODE [PK],
    TEST_NAME,
    REQUESTED_AT,
    ORDER_STATE,
    VISIT_CODE [FK F57]
)
```

- Candidate keys: (ORDER_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Test Order • R40, R41 • FR-22 • U4
- F57 (VISIT_CODE) → CONSULTATION (VISIT_CODE) · R40

### T39 • REPORT

An external result version. A per-order version number distinguishes corrections, and one released version may be marked current.

```text
REPORT(
    REPORT_CODE [PK],
    VERSION_NUMBER,
    IS_CURRENT_RELEASED,
    SOURCE,
    RESULT,
    RECEIVED_AT,
    REVIEWED_AT [?],
    RELEASED_AT [?],
    ORDER_CODE [FK F58]
)
```

- Candidate keys: (REPORT_CODE) / (ORDER_CODE, VERSION_NUMBER)
- Alternate keys: (ORDER_CODE, VERSION_NUMBER)
- Other uniqueness: Version numbers are unique within an order. At most one released version per order is marked current; a current release requires RELEASED_AT.
- Source: Report • R41 • FR-22 • U4

## Inpatient stays
- F58 (ORDER_CODE) → TEST_ORDER (ORDER_CODE) · R41

### T40 • ADMISSION

One hospital stay. Readmission creates a new stay, while transfers do not.

```text
ADMISSION(
    STAY_REFERENCE [PK],
    ADMITTED_AT,
    DISCHARGED_AT [?],
    PATIENT_CODE [FK F59],
    BRANCH_CODE [FK F60],
    DISCHARGE_DOCTOR_CODE [FK F61 ?]
)
```

- Candidate keys: (STAY_REFERENCE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Admission • R42, R43, R46, R49 • FR-38, FR-40, FR-41, FR-42 • A09
- F59 (PATIENT_CODE) → PATIENT (PERSON_CODE) · R42
- F60 (BRANCH_CODE) → BRANCH (BRANCH_CODE) · R43
- F61 (DISCHARGE_DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R49

### T41 • WARD

Named care area belonging to a site. ICU is one ward category.

```text
WARD(
    WARD_CODE [PK],
    TITLE,
    WARD_TYPE,
    BRANCH_CODE [FK F62]
)
```

- Candidate keys: (WARD_CODE)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Ward • R44, R45 • FR-39 • A09
- F62 (BRANCH_CODE) → BRANCH (BRANCH_CODE) · R44

### T42 • BED

Numbered capacity within one ward. A number can recur in other wards.

```text
BED(
    WARD_CODE [PK FK F63],
    BED_NUMBER [PK]
)
```

- Candidate keys: (WARD_CODE, BED_NUMBER)
- Alternate keys: None
- Other uniqueness: No additional unconditional uniqueness assumed.
- Source: Bed • R45, R47 • FR-39, FR-40 • A09
- F63 (WARD_CODE) → WARD (WARD_CODE) · R45

### T43 • OCCUPANCY

Time-bounded bed use within a stay. Positive half-open intervals preserve contiguous transfers at second-level precision.

```text
OCCUPANCY(
    MOVEMENT_CODE [PK],
    ENTERED_AT,
    EXITED_AT [?],
    STAY_REFERENCE [FK F64],
    WARD_CODE [FK F65],
    BED_NUMBER [FK F65],
    RESPONSIBLE_DOCTOR_CODE [FK F66]
)
```

- Candidate keys: (MOVEMENT_CODE) / (STAY_REFERENCE, ENTERED_AT) / (WARD_CODE, BED_NUMBER, ENTERED_AT)
- Alternate keys: Two derived temporal candidates under C34–C35, counted separately from declared AKs.
- Other uniqueness: Positive non-overlapping intervals prevent equal starts for a stay or bed.
- Source: Occupancy • R46, R47, R48 • FR-38, FR-40, FR-41 • A09
- F64 (STAY_REFERENCE) → ADMISSION (STAY_REFERENCE) · R46
- F65 (WARD_CODE, BED_NUMBER) → BED (WARD_CODE, BED_NUMBER) · R47
- F66 (RESPONSIBLE_DOCTOR_CODE) → DOCTOR (PERSON_CODE) · R48
