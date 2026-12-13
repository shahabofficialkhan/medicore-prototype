# 03 Primary keys

All primary key components are mandatory. Dedicated history identifiers preserve repeated identical events.

| Relation | Primary key | Reason |
|---|---|---|
| PERSON | PERSON_CODE | Approved identifier of the person. |
| ACCOUNT | ACCOUNT_CODE | Approved identifier of the account. |
| PATIENT | PERSON_CODE | Shared Person identity. The entire key is also a foreign key. |
| GRANT | GRANT_CODE | Retain the approved code so the relationship has its own identity. |
| HEALTH_ITEM | ITEM_CODE | Approved identifier of the health item. |
| NOTICE | NOTICE_CODE | Approved identifier of the notice. |
| DOCTOR | PERSON_CODE | Shared Person identity. The entire key is also a foreign key. |
| SPECIALTY | SPECIALTY_CODE | Approved identifier of the specialty. |
| DOCTOR_SPECIALTY | DOCTOR_CODE, SPECIALTY_CODE | The participant pair identifies one link. |
| DOCTOR_QUALIFICATION | PERSON_CODE, QUALIFICATION | A given value occurs once per owner. |
| PRACTICE | PRACTICE_CODE | Approved identifier of the practice. |
| BLOCK | BLOCK_CODE | Approved identifier of the block. |
| HOSPITAL | HOSPITAL_CODE | Approved identifier of the hospital. |
| HOSPITAL_PREFERENCE | HOSPITAL_CODE, PREFERENCE | A given value occurs once per owner. |
| HOSPITAL_SETTING_HISTORY | SETTING_EVENT_CODE | Dedicated event identity preserves repeated identical changes. |
| BRANCH | BRANCH_CODE | Approved identifier of the branch. |
| DEPARTMENT | DEPARTMENT_CODE | Approved identifier of the department. |
| UNIT | UNIT_CODE | Retain the approved code so the relationship has its own identity. |
| STAFF | PERSON_CODE | Shared Person identity. The entire key is also a foreign key. |
| STAFF_DUTY | DUTY_CODE | Retain the approved code so the relationship has its own identity. |
| DUTY_PERMISSION | DUTY_CODE, PERMISSION | A given value occurs once per owner. |
| AFFILIATION | AFFILIATION_CODE | Retain the approved code so the relationship has its own identity. |
| AFFILIATION_REVIEW | REVIEW_EVENT_CODE | Dedicated event identity preserves repeated reviews; reason may be absent. |
| PLACEMENT | PLACEMENT_CODE | Retain the approved code so the relationship has its own identity. |
| SESSION | SESSION_CODE | Approved identifier of the session. |
| SLOT | SLOT_CODE | Approved identifier of the slot. |
| APPOINTMENT | BOOKING_REFERENCE | Approved identifier of the appointment. |
| CHANGE | REQUEST_CODE | Retain the approved code so the relationship has its own identity. |
| CHANGE_SLOT | REQUEST_CODE, SLOT_CODE | The participant pair identifies one link. |
| REGISTRATION | REGISTRATION_CODE | Retain the approved code so the relationship has its own identity. |
| CONSULTATION | VISIT_CODE | Approved identifier of the consultation. |
| CONSULTATION_SYMPTOM | VISIT_CODE, SYMPTOM | A given value occurs once per owner. |
| CONSULTATION_AMENDMENT | AMENDMENT_CODE | Dedicated event identity preserves repeated identical amendments. |
| DIAGNOSIS | FINDING_CODE | Approved identifier of the diagnosis. |
| PAYMENT | RECEIPT_REFERENCE | Approved identifier of the payment. |
| PRESCRIPTION | PRESCRIPTION_CODE | Approved identifier of the prescription. |
| RX_LINE | PRESCRIPTION_CODE, LINE_NUMBER | Owner key plus local number. The number may repeat under another owner. |
| TEST_ORDER | ORDER_CODE | Approved identifier of the test order. |
| REPORT | REPORT_CODE | Approved identifier of the report. |
| ADMISSION | STAY_REFERENCE | Approved identifier of the admission. |
| WARD | WARD_CODE | Approved identifier of the ward. |
| BED | WARD_CODE, BED_NUMBER | Owner key plus local number. The number may repeat under another owner. |
| OCCUPANCY | MOVEMENT_CODE | Retain the approved code so the relationship has its own identity. |

## Alternate keys

| Relation | Alternate key | Evidence |
|---|---|---|
| ACCOUNT | LOGIN | Approved alternate identifier |
| STAFF | STAFF_NUMBER | Approved alternate identifier |
| CONSULTATION | BOOKING_REFERENCE | R34 • one consultation per booking |
| UNIT | DEPARTMENT_CODE, BRANCH_CODE | Approved uniqueness decision • one unit per department and branch |
| SLOT | SESSION_CODE, STARTS_AT | Approved uniqueness decision • one slot start per session |
| SLOT | SESSION_CODE, ENDS_AT | C18 exact duration and unique start |
| REGISTRATION | HOSPITAL_CODE, LOCAL_REFERENCE | Approved uniqueness decision • one local reference per hospital |
| REPORT | ORDER_CODE, VERSION_NUMBER | Approved version identity • one version number per test order |
