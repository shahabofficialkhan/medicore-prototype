# 08 Traceability

T numbers correspond to the drawing order. Relation evidence includes participation at either end. MV denotes an owner collection. I01–03 are inheritance. Original FR and NFR labels refer to the approved requirement matrix. U1–U5 and the approval note override earlier proposal labels. NFR rows indicate relevant records, not proof of execution.

| Relation | Origin | Links | Requirements | Rules |
|---|---|---|---|---|
| PERSON | Person | R01, R02, R04, R27, R30, R51, R54 | FR-01, FR-02, FR-03, FR-05, FR-07, FR-09, FR-11, FR-12, FR-13, FR-18, FR-24, FR-31 | A01, A10, U1, U3, U4 |
| ACCOUNT | Account | R01 | FR-01, FR-13, FR-31 | A01, A10 |
| PATIENT | Patient | R05, R06, R07, R28, R42, I01 | FR-02, FR-03, FR-04, FR-05, FR-07, FR-10, FR-11, FR-19, FR-32, FR-38 | A01, A02, A05, A09, U1, U4 |
| GRANT | Grant | R04, R05 | FR-03, FR-04, FR-05 | A02, U1 |
| HEALTH_ITEM | Health Item | R06, R54 | FR-11, FR-19 | U4 |
| NOTICE | Notice | R02, R03, R52 | FR-12, FR-18, FR-24 | A04, A10, U3 |
| DOCTOR | Doctor | R09, R11, R14, R19, R26, R35, R48, R49, I02 | FR-06, FR-13, FR-14, FR-15, FR-16, FR-20, FR-29, FR-38, FR-40, FR-41 | A03, A04, A06, A09, U4 |
| SPECIALTY | Specialty | R19 | FR-06, FR-13 | A03 |
| DOCTOR_SPECIALTY | Doctor practises Specialty | R19 | FR-06, FR-13 | A03 |
| DOCTOR_QUALIFICATION | Doctor / Qualifications | MV1 | FR-13, FR-14, FR-20 | A04 |
| PRACTICE | Practice | R11, R15 | FR-14, FR-15 | A04 |
| BLOCK | Block | R26 | FR-16, FR-18 | A06, U3 |
| HOSPITAL | Hospital | R08, R10, R20, R21, R23 | FR-26, FR-27, FR-28, FR-29, FR-31, FR-32, FR-37 | A03, A04, A05 |
| HOSPITAL_PREFERENCE | Hospital / Preferences | MV2 | FR-26, FR-37 | A03 |
| HOSPITAL_SETTING_HISTORY | Hospital / Settings history | MV3 | FR-26, FR-37 | A03 |
| BRANCH | Branch | R21, R22, R25, R43, R44 | FR-27, FR-28, FR-31, FR-38, FR-39 | A03, A05, A09 |
| DEPARTMENT | Department | R18, R20 | FR-28 | A03 |
| UNIT | Unit | R13, R18, R22 | FR-28, FR-30, FR-33 | A03 |
| STAFF | Staff | R24, R36, R53, I03 | FR-29, FR-31, FR-33 | A05 |
| STAFF_DUTY | Staff Duty | R23, R24, R25 | FR-26, FR-31, FR-37 | A05 |
| DUTY_PERMISSION | Staff Duty / Permissions | MV5 | FR-26, FR-31, FR-37 | A05 |
| AFFILIATION | Affiliation | R09, R10, R12, R52, R53 | FR-14, FR-24, FR-29, FR-30 | A04, A05, U2 |
| AFFILIATION_REVIEW | Affiliation / Review history | MV4 | FR-14, FR-29, FR-30 | A04, U2 |
| PLACEMENT | Placement | R12, R13, R16 | FR-15, FR-28, FR-30 | A03, A04, U2 |
| SESSION | Session | R14, R15, R16, R17 | FR-14, FR-15, FR-17, FR-30 | A04, A06 |
| SLOT | Slot | R17, R29, R50 | FR-07, FR-09, FR-15, FR-16, FR-18 | A06, A08, U3 |
| APPOINTMENT | Appointment | R03, R27, R28, R29, R31, R32, R33, R34, R36 | FR-07, FR-08, FR-09, FR-12, FR-18, FR-20, FR-25, FR-33 | A01, A05, A06, A07, A08, U3, U5 |
| CHANGE | Change | R30, R31, R32, R50, R51 | FR-09, FR-18 | A08, U3 |
| CHANGE_SLOT | Change offers Slot | R50 | FR-09, FR-18 | U3 |
| REGISTRATION | Registration | R07, R08 | FR-32 | A05 |
| CONSULTATION | Consultation | R34, R35, R37, R39, R40 | FR-19, FR-20, FR-21, FR-22 | A07, U4 |
| CONSULTATION_SYMPTOM | Consultation / Symptoms | MV6 | FR-19, FR-20, FR-21 | A07, U4 |
| CONSULTATION_AMENDMENT | Consultation / Amendments | MV7 | FR-19, FR-20, FR-21 | A07, U4 |
| DIAGNOSIS | Diagnosis | R39 | FR-21 | U4 |
| PAYMENT | Payment | R33 | FR-25 | U5 |
| PRESCRIPTION | Prescription | R37, R38 | FR-22 | U4 |
| RX_LINE | Rx Line | R38 | FR-22 | U4 |
| TEST_ORDER | Test Order | R40, R41 | FR-22 | U4 |
| REPORT | Report | R41 | FR-22 | U4 |
| ADMISSION | Admission | R42, R43, R46, R49 | FR-38, FR-40, FR-41, FR-42 | A09 |
| WARD | Ward | R44, R45 | FR-39 | A09 |
| BED | Bed | R45, R47 | FR-39, FR-40 | A09 |
| OCCUPANCY | Occupancy | R46, R47, R48 | FR-38, FR-40, FR-41 | A09 |

## All approved links

| ID | Fact | A / B | Mapping | Location | Requirement | Rule |
|---|---|---|---|---|---|---|
| R01 | Person holds Account | 0..* / 1..1 | 1:N | ACCOUNT.PERSON_CODE required | FR-01, FR-31 | A01 |
| R02 | Person receives Notice | 0..* / 1..1 | 1:N | NOTICE.RECIPIENT_CODE required | FR-12, FR-24 | A10 |
| R03 | Notice concerns Appointment | 0..1 / 0..* | 1:N | NOTICE.BOOKING_REFERENCE optional | FR-12, FR-18 | U3 |
| R04 | Person receives rights Grant | 0..* / 1..1 | 1:N | GRANT.DELEGATE_CODE required | FR-03, FR-05 | U1 |
| R05 | Patient is subject of Grant | 0..* / 1..1 | 1:N | GRANT.PATIENT_CODE required | FR-04, FR-05 | A02 U1 |
| R06 | Patient has Health Item | 0..* / 1..1 | 1:N | HEALTH_ITEM.PATIENT_CODE required | FR-11, FR-19 | U4 |
| R07 | Patient enrols via Registration | 0..* / 1..1 | 1:N | REGISTRATION.PATIENT_CODE required | FR-32 | A05 |
| R08 | Hospital records Registration | 0..* / 1..1 | 1:N | REGISTRATION.HOSPITAL_CODE required | FR-32 | A05 |
| R09 | Doctor requests Affiliation | 0..* / 1..1 | 1:N | AFFILIATION.DOCTOR_CODE required | FR-14, FR-29 | A04 |
| R10 | Hospital reviews Affiliation | 0..* / 1..1 | 1:N | AFFILIATION.HOSPITAL_CODE required | FR-29 | A04 |
| R11 | Doctor runs Practice | 0..* / 1..1 | 1:N | PRACTICE.DOCTOR_CODE required | FR-14 | A04 |
| R12 | Affiliation permits Placement | 0..* / 1..1 | 1:N | PLACEMENT.AFFILIATION_CODE required | FR-30 | U2 |
| R13 | Unit hosts Placement | 0..* / 1..1 | 1:N | PLACEMENT.UNIT_CODE required | FR-28, FR-30 | A03 |
| R14 | Doctor publishes Session | 0..* / 1..1 | 1:N | SESSION.DOCTOR_CODE required | FR-15 | A06 |
| R15 | Session uses Practice | 0..1 / 0..* | 1:N | SESSION.PRACTICE_CODE optional | FR-14, FR-15 | A04 |
| R16 | Session uses Placement | 0..1 / 0..* | 1:N | SESSION.PLACEMENT_CODE optional | FR-15, FR-30 | A04 |
| R17 | Session contains Slot | 1..* / 1..1 | 1:N | SLOT.SESSION_CODE required | FR-15 | A06 |
| R18 | Department operates via Unit | 0..* / 1..1 | 1:N | UNIT.DEPARTMENT_CODE required | FR-28 | A03 |
| R19 | Doctor practises Specialty | 0..* / 0..* | M:N | DOCTOR_SPECIALTY • pair key | FR-06, FR-13 | A03 |
| R20 | Hospital owns Department | 0..* / 1..1 | 1:N | DEPARTMENT.HOSPITAL_CODE required | FR-28 | A03 |
| R21 | Hospital owns Branch | 0..* / 1..1 | 1:N | BRANCH.HOSPITAL_CODE required | FR-27 | A03 |
| R22 | Branch offers Unit | 0..* / 1..1 | 1:N | UNIT.BRANCH_CODE required | FR-28 | A03 |
| R23 | Hospital authorises Staff Duty | 0..* / 1..1 | 1:N | STAFF_DUTY.HOSPITAL_CODE required | FR-31 | A05 |
| R24 | Staff performs Staff Duty | 0..* / 1..1 | 1:N | STAFF_DUTY.STAFF_CODE required | FR-31 | A05 |
| R25 | Branch limits Staff Duty | 0..* / 0..1 | 1:N | STAFF_DUTY.BRANCH_CODE optional | FR-31 | A05 |
| R26 | Doctor declares Block | 0..* / 1..1 | 1:N | BLOCK.DOCTOR_CODE required | FR-16 | A06 |
| R27 | Person books Appointment | 0..* / 1..1 | 1:N | APPOINTMENT.BOOKER_CODE required | FR-07 | A01 |
| R28 | Patient receives Appointment | 0..* / 1..1 | 1:N | APPOINTMENT.PATIENT_CODE required | FR-07 | A01 |
| R29 | Slot reserved by Appointment | 0..* / 1..1 | 1:N | APPOINTMENT.SLOT_CODE required | FR-07, FR-09 | A06 A08 |
| R30 | Person requests Change | 0..* / 1..1 | 1:N | CHANGE.REQUESTER_CODE required | FR-09, FR-18 | U3 |
| R31 | Appointment anchors Change | 0..* / 1..1 | 1:N | CHANGE.ORIGINAL_REFERENCE required | FR-09, FR-18 | A08 |
| R32 | Change creates Appointment | 0..1 / 0..1 | 1:1 | CHANGE.REPLACEMENT_REFERENCE optional unique when present | FR-18 | U3 |
| R33 | Appointment has receipt Payment | 0..* / 1..1 | 1:N | PAYMENT.BOOKING_REFERENCE required | FR-25 | U5 |
| R34 | Appointment leads to Consultation | 0..1 / 1..1 | 1:1 | CONSULTATION.BOOKING_REFERENCE required unique | FR-20 | A07 |
| R35 | Doctor conducts Consultation | 0..* / 1..1 | 1:N | CONSULTATION.TREATING_DOCTOR_CODE required | FR-20 | U4 |
| R36 | Staff checks in Appointment | 0..* / 0..1 | 1:N | APPOINTMENT.CHECKIN_STAFF_CODE optional | FR-33 | A05 |
| R37 | Consultation issues Prescription | 0..* / 1..1 | 1:N | PRESCRIPTION.VISIT_CODE required | FR-22 | U4 |
| R38 | Prescription identifies Rx Line | 1..* / 1..1 | Identifying | RX_LINE.PRESCRIPTION_CODE required | FR-22 | U4 |
| R39 | Consultation records Diagnosis | 0..* / 1..1 | 1:N | DIAGNOSIS.VISIT_CODE required | FR-21 | U4 |
| R40 | Consultation orders Test Order | 0..* / 1..1 | 1:N | TEST_ORDER.VISIT_CODE required | FR-22 | U4 |
| R41 | Test Order returns Report | 0..* / 1..1 | 1:N | REPORT.ORDER_CODE required | FR-22 | U4 |
| R42 | Patient undergoes Admission | 0..* / 1..1 | 1:N | ADMISSION.PATIENT_CODE required | FR-38 | A09 |
| R43 | Branch admits Admission | 0..* / 1..1 | 1:N | ADMISSION.BRANCH_CODE required | FR-38 | A09 |
| R44 | Branch contains Ward | 0..* / 1..1 | 1:N | WARD.BRANCH_CODE required | FR-39 | A09 |
| R45 | Ward identifies Bed | 0..* / 1..1 | Identifying | BED.WARD_CODE required | FR-39 | A09 |
| R46 | Admission spans Occupancy | 1..* / 1..1 | 1:N | OCCUPANCY.STAY_REFERENCE required | FR-38, FR-40 | A09 |
| R47 | Bed houses Occupancy | 0..* / 1..1 | 1:N | OCCUPANCY.WARD_CODE, BED_NUMBER required | FR-40 | A09 |
| R48 | Doctor directs Occupancy | 0..* / 1..1 | 1:N | OCCUPANCY.RESPONSIBLE_DOCTOR_CODE required | FR-38, FR-40 | A09 |
| R49 | Doctor discharges Admission | 0..* / 0..1 | 1:N | ADMISSION.DISCHARGE_DOCTOR_CODE optional | FR-41 | A09 |
| R50 | Change offers Slot | 0..* / 0..* | M:N | CHANGE_SLOT • pair key | FR-09, FR-18 | U3 |
| R51 | Person responds to Change | 0..* / 0..1 | 1:N | CHANGE.RESPONDER_CODE optional | FR-09, FR-18 | U3 |
| R52 | Notice concerns Affiliation | 0..1 / 0..* | 1:N | NOTICE.AFFILIATION_CODE optional | FR-24 | A04 |
| R53 | Staff reviews Affiliation | 0..* / 0..1 | 1:N | AFFILIATION.REVIEWER_STAFF_CODE optional | FR-29 | A05 |
| R54 | Person submits Health Item | 0..* / 0..1 | 1:N | HEALTH_ITEM.SUBMITTER_CODE optional | FR-11 | U4 |

## Requirement index

| ID | Requirement | Affected relations | Rule | Review |
|---|---|---|---|---|
| FR-01 | Account access | PERSON, ACCOUNT | A01 | Unique login, no shared credentials |
| FR-02 | Reusable profile | PERSON, PATIENT | A01 | Contact is not identity |
| FR-03 | Family profiles | PERSON, PATIENT, GRANT | A01 | One history per recipient |
| FR-04 | Guardian access | GRANT | A02 | Verify scope and expiry |
| FR-05 | Adult delegation | GRANT | U1 | Separate booking and clinical flags |
| FR-06 | Provider search | DOCTOR, SPECIALTY, SLOT, DOCTOR_SPECIALTY | A04 | Query approved offers |
| FR-07 | Reservation | PERSON, PATIENT, APPOINTMENT, SLOT | A01 A06 | Guest policy open |
| FR-08 | Booking history | APPOINTMENT, CHANGE | A08 | Do not overwrite |
| FR-09 | Change requests | CHANGE, APPOINTMENT, CHANGE_SLOT | A08 U3 | Keep refusal |
| FR-10 | Care timeline | CONSULTATION, PATIENT | A07 | Derive by recipient |
| FR-11 | Health profile | HEALTH_ITEM, PATIENT | U1 B01 | Uploads pending |
| FR-12 | Notifications | NOTICE | A10 U3 | Only authorised content |
| FR-13 | Professional account | DOCTOR, ACCOUNT, SPECIALTY, DOCTOR_SPECIALTY, DOCTOR_QUALIFICATION | A01 | Profile separate from login |
| FR-14 | Practice settings | AFFILIATION, PRACTICE, DOCTOR_QUALIFICATION, AFFILIATION_REVIEW | U2 | Independent work permitted |
| FR-15 | Session planning | SESSION, SLOT | A06 | Repeat dated sessions |
| FR-16 | Availability | BLOCK, SLOT | A06 | Check across settings |
| FR-17 | Calendar | APPOINTMENT, SESSION | A07 | Date filters are views |
| FR-18 | Doctor-initiated changes | CHANGE, NOTICE, CHANGE_SLOT | U3 | Do not discard original |
| FR-19 | Patient directory | PATIENT, CONSULTATION, GRANT, CONSULTATION_SYMPTOM, CONSULTATION_AMENDMENT | A10 | History alone grants no access |
| FR-20 | Consultation completion | CONSULTATION, DOCTOR_QUALIFICATION, CONSULTATION_SYMPTOM, CONSULTATION_AMENDMENT | A07 | Optional until care begins |
| FR-21 | Clinical detail | CONSULTATION, DIAGNOSIS, CONSULTATION_SYMPTOM, CONSULTATION_AMENDMENT | U4 | Preserve author |
| FR-22 | Prescriptions and tests | PRESCRIPTION, RX_LINE, TEST_ORDER, REPORT | U4 | External results only |
| FR-23 | Activity report | CONSULTATION, PATIENT | A07 | Distinct people, D6 open |
| FR-24 | Professional alerts | NOTICE, PERSON | A10 | Same notification concept |
| FR-25 | Fee summary | APPOINTMENT, PAYMENT | U5 | Latest brief includes receipts |
| FR-26 | Hospital profile | HOSPITAL, STAFF_DUTY, HOSPITAL_PREFERENCE, HOSPITAL_SETTING_HISTORY, DUTY_PERMISSION | A03 | Never a shared login |
| FR-27 | Branch directory | HOSPITAL, BRANCH | A03 | Retain inactive sites |
| FR-28 | Departments | DEPARTMENT, UNIT | A03 | Specialty differs |
| FR-29 | Affiliation review | AFFILIATION, STAFF, AFFILIATION_REVIEW | A04 | Review history |
| FR-30 | Doctor roster | PLACEMENT, AFFILIATION, AFFILIATION_REVIEW | U2 | Check active periods |
| FR-31 | Staff accounts | STAFF, STAFF_DUTY, ACCOUNT, DUTY_PERMISSION | A05 | Revoke without deletion |
| FR-32 | Local patient registration | REGISTRATION | A05 | Distinct from booking |
| FR-33 | Daily OPD list | APPOINTMENT, STAFF | A07 | Time distinct from completion |
| FR-34 | Schedule oversight | SESSION, SLOT, BLOCK | A06 | Read only for admins |
| FR-35 | Hospital dashboard | APPOINTMENT, UNIT, AFFILIATION | A03 | Waiting definition open |
| FR-36 | Operational reports | REGISTRATION, STAFF_DUTY, PLACEMENT | A08 | Count base events once |
| FR-37 | Settings | HOSPITAL, STAFF_DUTY, HOSPITAL_PREFERENCE, HOSPITAL_SETTING_HISTORY, DUTY_PERMISSION | A05 | Accountable changes |
| FR-38 | Admission | ADMISSION, DOCTOR | A09 | New reference per stay |
| FR-39 | Ward and bed availability | WARD, BED | A09 | Owner required |
| FR-40 | Transfer | OCCUPANCY, BED | A09 | Atomic move |
| FR-41 | Discharge | ADMISSION, OCCUPANCY | A09 | Release bed |
| FR-42 | Stay history and totals | ADMISSION, OCCUPANCY | A09 | Count admissions once |
| NFR-01 | Access isolation | ACCOUNT, GRANT, STAFF_DUTY | A10 | Test revocation |
| NFR-02 | Credential protection | ACCOUNT | A10 | No clear password |
| NFR-03 | Concurrent booking | APPOINTMENT, SLOT | A06 | Execution test later |
| NFR-04 | Reliable updates | CHANGE, OCCUPANCY | A08 A09 | Rollback is behavioural |
| NFR-05 | Record integrity | BRANCH, APPOINTMENT | A03 A10 | Verify mandatory links |
| NFR-06 | Persistence | APPOINTMENT | A10 | Restart test later |
| NFR-07 | Historical accuracy | PLACEMENT, CHANGE | A08 | Proposed assurance |
| NFR-08 | Auditability and confidentiality | GRANT | A10 | Proposed only |
| NFR-09 | Backup and recovery | ADMISSION, APPOINTMENT | A10 | Procedure, not entity |
