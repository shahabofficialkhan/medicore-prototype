# 04 Foreign keys

Each numbered constraint references the complete target primary key. An optional reference may be absent. Referenced identities cannot be orphaned. Deactivation preserves history. No automatic deletion rule is implied.

| ID | Relation | Local attributes | Target | Referenced attributes | Presence | Purpose |
|---|---|---|---|---|---|---|
| F01 | ACCOUNT | PERSON_CODE | PERSON | PERSON_CODE | Required | R01 • Person holds Account |
| F02 | PATIENT | PERSON_CODE | PERSON | PERSON_CODE | Required | I01 • Inherited person identity |
| F03 | GRANT | DELEGATE_CODE | PERSON | PERSON_CODE | Required | R04 • Person receives rights Grant |
| F04 | GRANT | PATIENT_CODE | PATIENT | PERSON_CODE | Required | R05 • Patient is subject of Grant |
| F05 | HEALTH_ITEM | PATIENT_CODE | PATIENT | PERSON_CODE | Required | R06 • Patient has Health Item |
| F06 | HEALTH_ITEM | SUBMITTER_CODE | PERSON | PERSON_CODE | Optional | R54 • Person submits Health Item |
| F07 | NOTICE | RECIPIENT_CODE | PERSON | PERSON_CODE | Required | R02 • Person receives Notice |
| F08 | NOTICE | BOOKING_REFERENCE | APPOINTMENT | BOOKING_REFERENCE | Optional | R03 • Notice concerns Appointment |
| F09 | NOTICE | AFFILIATION_CODE | AFFILIATION | AFFILIATION_CODE | Optional | R52 • Notice concerns Affiliation |
| F10 | DOCTOR | PERSON_CODE | PERSON | PERSON_CODE | Required | I02 • Inherited person identity |
| F11 | DOCTOR_SPECIALTY | DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R19 • Doctor practises Specialty |
| F12 | DOCTOR_SPECIALTY | SPECIALTY_CODE | SPECIALTY | SPECIALTY_CODE | Required | R19 • Doctor practises Specialty |
| F13 | DOCTOR_QUALIFICATION | PERSON_CODE | DOCTOR | PERSON_CODE | Required | MV1 • Doctor owns qualifications |
| F14 | PRACTICE | DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R11 • Doctor runs Practice |
| F15 | BLOCK | DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R26 • Doctor declares Block |
| F16 | HOSPITAL_PREFERENCE | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | MV2 • Hospital owns preferences |
| F17 | HOSPITAL_SETTING_HISTORY | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | MV3 • Hospital owns settings history |
| F18 | BRANCH | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | R21 • Hospital owns Branch |
| F19 | DEPARTMENT | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | R20 • Hospital owns Department |
| F20 | UNIT | DEPARTMENT_CODE | DEPARTMENT | DEPARTMENT_CODE | Required | R18 • Department operates via Unit |
| F21 | UNIT | BRANCH_CODE | BRANCH | BRANCH_CODE | Required | R22 • Branch offers Unit |
| F22 | STAFF | PERSON_CODE | PERSON | PERSON_CODE | Required | I03 • Inherited person identity |
| F23 | STAFF_DUTY | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | R23 • Hospital authorises Staff Duty |
| F24 | STAFF_DUTY | STAFF_CODE | STAFF | PERSON_CODE | Required | R24 • Staff performs Staff Duty |
| F25 | STAFF_DUTY | BRANCH_CODE | BRANCH | BRANCH_CODE | Optional | R25 • Branch limits Staff Duty |
| F26 | DUTY_PERMISSION | DUTY_CODE | STAFF_DUTY | DUTY_CODE | Required | MV5 • Staff Duty owns permissions |
| F27 | AFFILIATION | DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R09 • Doctor requests Affiliation |
| F28 | AFFILIATION | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | R10 • Hospital reviews Affiliation |
| F29 | AFFILIATION | REVIEWER_STAFF_CODE | STAFF | PERSON_CODE | Optional | R53 • Staff reviews Affiliation |
| F30 | AFFILIATION_REVIEW | AFFILIATION_CODE | AFFILIATION | AFFILIATION_CODE | Required | MV4 • Affiliation owns review history |
| F31 | PLACEMENT | AFFILIATION_CODE | AFFILIATION | AFFILIATION_CODE | Required | R12 • Affiliation permits Placement |
| F32 | PLACEMENT | UNIT_CODE | UNIT | UNIT_CODE | Required | R13 • Unit hosts Placement |
| F33 | SESSION | DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R14 • Doctor publishes Session |
| F34 | SESSION | PRACTICE_CODE | PRACTICE | PRACTICE_CODE | Optional | R15 • Session uses Practice |
| F35 | SESSION | PLACEMENT_CODE | PLACEMENT | PLACEMENT_CODE | Optional | R16 • Session uses Placement |
| F36 | SLOT | SESSION_CODE | SESSION | SESSION_CODE | Required | R17 • Session contains Slot |
| F37 | APPOINTMENT | BOOKER_CODE | PERSON | PERSON_CODE | Required | R27 • Person books Appointment |
| F38 | APPOINTMENT | PATIENT_CODE | PATIENT | PERSON_CODE | Required | R28 • Patient receives Appointment |
| F39 | APPOINTMENT | SLOT_CODE | SLOT | SLOT_CODE | Required | R29 • Slot reserved by Appointment |
| F40 | APPOINTMENT | CHECKIN_STAFF_CODE | STAFF | PERSON_CODE | Optional | R36 • Staff checks in Appointment |
| F41 | CHANGE | REQUESTER_CODE | PERSON | PERSON_CODE | Required | R30 • Person requests Change |
| F42 | CHANGE | ORIGINAL_REFERENCE | APPOINTMENT | BOOKING_REFERENCE | Required | R31 • Appointment anchors Change |
| F43 | CHANGE | REPLACEMENT_REFERENCE | APPOINTMENT | BOOKING_REFERENCE | Optional | R32 • Change creates Appointment |
| F44 | CHANGE | RESPONDER_CODE | PERSON | PERSON_CODE | Optional | R51 • Person responds to Change |
| F45 | CHANGE_SLOT | REQUEST_CODE | CHANGE | REQUEST_CODE | Required | R50 • Change offers Slot |
| F46 | CHANGE_SLOT | SLOT_CODE | SLOT | SLOT_CODE | Required | R50 • Change offers Slot |
| F47 | REGISTRATION | PATIENT_CODE | PATIENT | PERSON_CODE | Required | R07 • Patient enrols via Registration |
| F48 | REGISTRATION | HOSPITAL_CODE | HOSPITAL | HOSPITAL_CODE | Required | R08 • Hospital records Registration |
| F49 | CONSULTATION | BOOKING_REFERENCE | APPOINTMENT | BOOKING_REFERENCE | Required | R34 • Appointment leads to Consultation |
| F50 | CONSULTATION | TREATING_DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R35 • Doctor conducts Consultation |
| F51 | CONSULTATION_SYMPTOM | VISIT_CODE | CONSULTATION | VISIT_CODE | Required | MV6 • Consultation owns symptoms |
| F52 | CONSULTATION_AMENDMENT | VISIT_CODE | CONSULTATION | VISIT_CODE | Required | MV7 • Consultation owns amendments |
| F53 | DIAGNOSIS | VISIT_CODE | CONSULTATION | VISIT_CODE | Required | R39 • Consultation records Diagnosis |
| F54 | PAYMENT | BOOKING_REFERENCE | APPOINTMENT | BOOKING_REFERENCE | Required | R33 • Appointment has receipt Payment |
| F55 | PRESCRIPTION | VISIT_CODE | CONSULTATION | VISIT_CODE | Required | R37 • Consultation issues Prescription |
| F56 | RX_LINE | PRESCRIPTION_CODE | PRESCRIPTION | PRESCRIPTION_CODE | Required | R38 • Prescription identifies Rx Line |
| F57 | TEST_ORDER | VISIT_CODE | CONSULTATION | VISIT_CODE | Required | R40 • Consultation orders Test Order |
| F58 | REPORT | ORDER_CODE | TEST_ORDER | ORDER_CODE | Required | R41 • Test Order returns Report |
| F59 | ADMISSION | PATIENT_CODE | PATIENT | PERSON_CODE | Required | R42 • Patient undergoes Admission |
| F60 | ADMISSION | BRANCH_CODE | BRANCH | BRANCH_CODE | Required | R43 • Branch admits Admission |
| F61 | ADMISSION | DISCHARGE_DOCTOR_CODE | DOCTOR | PERSON_CODE | Optional | R49 • Doctor discharges Admission |
| F62 | WARD | BRANCH_CODE | BRANCH | BRANCH_CODE | Required | R44 • Branch contains Ward |
| F63 | BED | WARD_CODE | WARD | WARD_CODE | Required | R45 • Ward identifies Bed |
| F64 | OCCUPANCY | STAY_REFERENCE | ADMISSION | STAY_REFERENCE | Required | R46 • Admission spans Occupancy |
| F65 | OCCUPANCY | WARD_CODE, BED_NUMBER | BED | WARD_CODE, BED_NUMBER | Required | R47 • Bed houses Occupancy |
| F66 | OCCUPANCY | RESPONSIBLE_DOCTOR_CODE | DOCTOR | PERSON_CODE | Required | R48 • Doctor directs Occupancy |

| F67 | BLOCK | RECORDED_BY | PERSON | PERSON_CODE | Required | L4 • Person records the block |
| F68 | HOSPITAL_SETTING_HISTORY | EDITOR | PERSON | PERSON_CODE | Required | L4 • Person edits hospital setting |
| F69 | AFFILIATION_REVIEW | REVIEWER | PERSON | PERSON_CODE | Required | L4 • Person reviews affiliation |
| F70 | CONSULTATION_AMENDMENT | AUTHOR | PERSON | PERSON_CODE | Required | L4 • Person authors amendment |
| F71 | CHANGE | DECIDED_BY | PERSON | PERSON_CODE | Optional | L4 • Person decides change request |
