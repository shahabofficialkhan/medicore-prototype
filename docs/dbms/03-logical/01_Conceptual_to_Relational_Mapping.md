# 01 Logical mapping
## Approved inputs
The archived Word report matches the standalone approved report byte for byte. This mapping uses the approval note, its registers, both conceptual drawings and the report. Where earlier text labels an approach proposed, the approval note accepts H1–H8 as drawn and leaves unstated policy details open. This logical model is for review.

## Mapping order
1. Give each of the 21 strong and eight associative types its existing identifier. Add the three inherited identities and two weak owner keys. These 34 relations preserve the conceptual subjects.
2. Reference the parent from the many side for 50 relationships, including two identifying links. A required parent is enforced on the child. The converse minimum of one needs an additional test for R17, R38 and R46.
3. For R32 the optional unique successor belongs on CHANGE. Both sides can exist alone. For R34 put the required unique reservation on CONSULTATION because every encounter needs a booking. Never require an encounter just to reserve a slot.
4. Resolve R19 and R50 with two pair-key bridges. Offering a slot is different from claiming it. No other relationship has two many ends.
5. Split composite values into their stated components. Extract seven value sets. An empty set has no rows. No event sequence, invented identifier or additional actor relationship is introduced.
6. Recompute three derived measures. Validate participation and business rules independently of structural keys.

## Reading the registers
A / B counts mean B per A followed by A per B. The subject order follows the approved verb. Role names such as BOOKER_CODE and PATIENT_CODE preserve meaning while targeting the inherited person identifier. All changes of naming are labels only. A minimum of zero on the parent side permits an empty set of children.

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

## All 160 attribute occurrences

| Type | Attribute | Treatment | Destination |
|---|---|---|---|
| Person | Person code | Direct | PERSON.PERSON_CODE |
| Person | Full name | Decompose | PERSON.GIVEN_NAME, FAMILY_NAME |
| Person | Contact | Decompose | PERSON.CONTACT_EMAIL, CONTACT_PHONE |
| Person | Address | Decompose | PERSON.STREET, CITY, POSTAL_DETAILS |
| Account | Account code | Direct | ACCOUNT.ACCOUNT_CODE |
| Account | Login | Direct | ACCOUNT.LOGIN |
| Account | Credential proof | Direct | ACCOUNT.CREDENTIAL_PROOF |
| Account | Login purpose | Direct | ACCOUNT.LOGIN_PURPOSE |
| Account | Account state | Direct | ACCOUNT.ACCOUNT_STATE |
| Patient | Person code | Inherited | PATIENT.PERSON_CODE |
| Patient | Birth date | Direct | PATIENT.BIRTH_DATE |
| Patient | Gender | Direct | PATIENT.GENDER |
| Patient | Age | Derived | Calculate only |
| Grant | Grant code | Direct | GRANT.GRANT_CODE |
| Grant | Relationship | Direct | GRANT.RELATIONSHIP |
| Grant | Authority basis | Direct | GRANT.AUTHORITY_BASIS |
| Grant | Verified at | Direct | GRANT.VERIFIED_AT |
| Grant | Can book | Direct | GRANT.CAN_BOOK |
| Grant | Can read | Direct | GRANT.CAN_READ |
| Grant | Can manage | Direct | GRANT.CAN_MANAGE |
| Grant | Valid from | Direct | GRANT.VALID_FROM |
| Grant | Ends at | Direct | GRANT.ENDS_AT |
| Health Item | Item code | Direct | HEALTH_ITEM.ITEM_CODE |
| Health Item | Category | Direct | HEALTH_ITEM.CATEGORY |
| Health Item | Description | Direct | HEALTH_ITEM.DESCRIPTION |
| Health Item | Recorded at | Direct | HEALTH_ITEM.RECORDED_AT |
| Health Item | Source | Direct | HEALTH_ITEM.SOURCE |
| Health Item | Verification | Direct | HEALTH_ITEM.VERIFICATION |
| Notice | Notice code | Direct | NOTICE.NOTICE_CODE |
| Notice | Event kind | Direct | NOTICE.EVENT_KIND |
| Notice | Due at | Direct | NOTICE.DUE_AT |
| Notice | Read at | Direct | NOTICE.READ_AT |
| Notice | Message | Direct | NOTICE.MESSAGE |
| Doctor | Person code | Inherited | DOCTOR.PERSON_CODE |
| Doctor | Professional name | Direct | DOCTOR.PROFESSIONAL_NAME |
| Doctor | Qualifications | Separate collection | DOCTOR_QUALIFICATION (QUALIFICATION) |
| Doctor | Experience | Direct | DOCTOR.EXPERIENCE |
| Doctor | Professional contact | Decompose | DOCTOR.PROFESSIONAL_PHONE, PROFESSIONAL_EMAIL |
| Specialty | Specialty code | Direct | SPECIALTY.SPECIALTY_CODE |
| Specialty | Title | Direct | SPECIALTY.TITLE |
| Practice | Practice code | Direct | PRACTICE.PRACTICE_CODE |
| Practice | Title | Direct | PRACTICE.TITLE |
| Practice | Address | Decompose | PRACTICE.STREET, CITY, POSTAL_DETAILS |
| Affiliation | Affiliation code | Direct | AFFILIATION.AFFILIATION_CODE |
| Affiliation | Arrangement | Direct | AFFILIATION.ARRANGEMENT |
| Affiliation | Requested at | Direct | AFFILIATION.REQUESTED_AT |
| Affiliation | Decision | Direct | AFFILIATION.DECISION |
| Affiliation | Effective from | Direct | AFFILIATION.EFFECTIVE_FROM |
| Affiliation | Ends at | Direct | AFFILIATION.ENDS_AT |
| Affiliation | Review history | Separate collection | AFFILIATION_REVIEW (REVIEW_ACTION, REVIEWER, REVIEWED_AT, REASON) |
| Placement | Placement code | Direct | PLACEMENT.PLACEMENT_CODE |
| Placement | Valid from | Direct | PLACEMENT.VALID_FROM |
| Placement | Ends at | Direct | PLACEMENT.ENDS_AT |
| Hospital | Hospital code | Direct | HOSPITAL.HOSPITAL_CODE |
| Hospital | Title | Direct | HOSPITAL.TITLE |
| Hospital | Official email | Direct | HOSPITAL.OFFICIAL_EMAIL |
| Hospital | Contact | Decompose | HOSPITAL.CONTACT_EMAIL, CONTACT_PHONE |
| Hospital | Address | Decompose | HOSPITAL.STREET, CITY, POSTAL_DETAILS |
| Hospital | Registration details | Direct | HOSPITAL.REGISTRATION_DETAILS |
| Hospital | State | Direct | HOSPITAL.STATE |
| Hospital | Preferences | Separate collection | HOSPITAL_PREFERENCE (PREFERENCE) |
| Hospital | Settings history | Separate collection | HOSPITAL_SETTING_HISTORY (CHANGED_PREFERENCE, EDITOR, CHANGED_AT) |
| Branch | Branch code | Direct | BRANCH.BRANCH_CODE |
| Branch | Title | Direct | BRANCH.TITLE |
| Branch | Address | Decompose | BRANCH.STREET, CITY, POSTAL_DETAILS |
| Branch | Contact | Decompose | BRANCH.CONTACT_EMAIL, CONTACT_PHONE |
| Branch | State | Direct | BRANCH.STATE |
| Department | Department code | Direct | DEPARTMENT.DEPARTMENT_CODE |
| Department | Title | Direct | DEPARTMENT.TITLE |
| Department | Description | Direct | DEPARTMENT.DESCRIPTION |
| Department | State | Direct | DEPARTMENT.STATE |
| Unit | Unit code | Direct | UNIT.UNIT_CODE |
| Unit | Service state | Direct | UNIT.SERVICE_STATE |
| Staff | Person code | Inherited | STAFF.PERSON_CODE |
| Staff | Staff number | Direct | STAFF.STAFF_NUMBER |
| Staff | Work contact | Decompose | STAFF.WORK_PHONE, WORK_EMAIL |
| Staff Duty | Duty code | Direct | STAFF_DUTY.DUTY_CODE |
| Staff Duty | Role | Direct | STAFF_DUTY.ROLE |
| Staff Duty | Permissions | Separate collection | DUTY_PERMISSION (PERMISSION) |
| Staff Duty | Valid from | Direct | STAFF_DUTY.VALID_FROM |
| Staff Duty | Ends at | Direct | STAFF_DUTY.ENDS_AT |
| Registration | Registration code | Direct | REGISTRATION.REGISTRATION_CODE |
| Registration | Local reference | Direct | REGISTRATION.LOCAL_REFERENCE |
| Registration | Registered at | Direct | REGISTRATION.REGISTERED_AT |
| Session | Session code | Direct | SESSION.SESSION_CODE |
| Session | Starts at | Direct | SESSION.STARTS_AT |
| Session | Ends at | Direct | SESSION.ENDS_AT |
| Session | Mode | Direct | SESSION.MODE |
| Session | Slot duration | Direct | SESSION.SLOT_DURATION |
| Slot | Slot code | Direct | SLOT.SLOT_CODE |
| Slot | Starts at | Direct | SLOT.STARTS_AT |
| Slot | Ends at | Direct | SLOT.ENDS_AT |
| Slot | Availability | Derived | Calculate only |
| Block | Block code | Direct | BLOCK.BLOCK_CODE |
| Block | Starts at | Direct | BLOCK.STARTS_AT |
| Block | Ends at | Direct | BLOCK.ENDS_AT |
| Block | Reason | Direct | BLOCK.REASON |
| Block | Recorded by | Direct | BLOCK.RECORDED_BY |
| Appointment | Booking reference | Direct | APPOINTMENT.BOOKING_REFERENCE |
| Appointment | Confirmed at | Direct | APPOINTMENT.CONFIRMED_AT |
| Appointment | Outcome | Direct | APPOINTMENT.OUTCOME |
| Appointment | Arrival time | Direct | APPOINTMENT.ARRIVAL_TIME |
| Appointment | Quoted fee | Direct | APPOINTMENT.QUOTED_FEE |
| Appointment | Currency | Direct | APPOINTMENT.CURRENCY |
| Change | Request code | Direct | CHANGE.REQUEST_CODE |
| Change | Action | Direct | CHANGE.ACTION |
| Change | Reason | Direct | CHANGE.REASON |
| Change | Requested at | Direct | CHANGE.REQUESTED_AT |
| Change | Decision | Direct | CHANGE.DECISION |
| Change | Decided at | Direct | CHANGE.DECIDED_AT |
| Change | Response | Direct | CHANGE.RESPONSE |
| Change | Responded at | Direct | CHANGE.RESPONDED_AT |
| Change | Decided by | Direct | CHANGE.DECIDED_BY |
| Consultation | Visit code | Direct | CONSULTATION.VISIT_CODE |
| Consultation | Started at | Direct | CONSULTATION.STARTED_AT |
| Consultation | Completed at | Direct | CONSULTATION.COMPLETED_AT |
| Consultation | Complaint | Direct | CONSULTATION.COMPLAINT |
| Consultation | Symptoms | Separate collection | CONSULTATION_SYMPTOM (SYMPTOM) |
| Consultation | Observations | Direct | CONSULTATION.OBSERVATIONS |
| Consultation | Plan | Direct | CONSULTATION.PLAN |
| Consultation | Follow up | Direct | CONSULTATION.FOLLOW_UP |
| Consultation | Release state | Direct | CONSULTATION.RELEASE_STATE |
| Consultation | Amendments | Separate collection | CONSULTATION_AMENDMENT (CORRECTION, AUTHOR, AMENDED_AT, PRIOR_VERSION) |
| Diagnosis | Finding code | Direct | DIAGNOSIS.FINDING_CODE |
| Diagnosis | Description | Direct | DIAGNOSIS.DESCRIPTION |
| Diagnosis | Recorded at | Direct | DIAGNOSIS.RECORDED_AT |
| Prescription | Prescription code | Direct | PRESCRIPTION.PRESCRIPTION_CODE |
| Prescription | Issued at | Direct | PRESCRIPTION.ISSUED_AT |
| Prescription | Release state | Direct | PRESCRIPTION.RELEASE_STATE |
| Rx Line | Line number | Direct | RX_LINE.LINE_NUMBER |
| Rx Line | Medicine name | Direct | RX_LINE.MEDICINE_NAME |
| Rx Line | Dose | Direct | RX_LINE.DOSE |
| Rx Line | Frequency | Direct | RX_LINE.FREQUENCY |
| Rx Line | Duration | Direct | RX_LINE.DURATION |
| Test Order | Order code | Direct | TEST_ORDER.ORDER_CODE |
| Test Order | Test name | Direct | TEST_ORDER.TEST_NAME |
| Test Order | Requested at | Direct | TEST_ORDER.REQUESTED_AT |
| Test Order | Order state | Direct | TEST_ORDER.ORDER_STATE |
| Report | Report code | Direct | REPORT.REPORT_CODE |
| Report | Source | Direct | REPORT.SOURCE |
| Report | Result | Direct | REPORT.RESULT |
| Report | Received at | Direct | REPORT.RECEIVED_AT |
| Report | Reviewed at | Direct | REPORT.REVIEWED_AT |
| Report | Released at | Direct | REPORT.RELEASED_AT |
| Payment | Receipt reference | Direct | PAYMENT.RECEIPT_REFERENCE |
| Payment | Amount | Direct | PAYMENT.AMOUNT |
| Payment | Currency | Direct | PAYMENT.CURRENCY |
| Payment | Received at | Direct | PAYMENT.RECEIVED_AT |
| Payment | Method | Direct | PAYMENT.METHOD |
| Admission | Stay reference | Direct | ADMISSION.STAY_REFERENCE |
| Admission | Admitted at | Direct | ADMISSION.ADMITTED_AT |
| Admission | Discharged at | Direct | ADMISSION.DISCHARGED_AT |
| Ward | Ward code | Direct | WARD.WARD_CODE |
| Ward | Title | Direct | WARD.TITLE |
| Ward | Ward type | Direct | WARD.WARD_TYPE |
| Bed | Bed number | Direct | BED.BED_NUMBER |
| Bed | Occupancy state | Derived | Calculate only |
| Occupancy | Movement code | Direct | OCCUPANCY.MOVEMENT_CODE |
| Occupancy | Entered at | Direct | OCCUPANCY.ENTERED_AT |
| Occupancy | Exited at | Direct | OCCUPANCY.EXITED_AT |

## Non-stored values

| Type | Derived value | Calculation |
|---|---|---|
| Patient | Age | Completed years from birth date at the chosen reference date. |
| Slot | Availability | Check session, active placement or practice, blocks and overlapping live reservations for the doctor as of the requested time. |
| Bed | Occupancy state | Occupied if a bed interval covers the observation instant. Otherwise available within the approved scope. |
