# 03  Attribute register
Requiredness is a proposed minimum for a completed record. Optional event times become mandatory when the event occurs. Repeated values remain conceptual collections. Qualification and symptom values can repeat independently. Profile permissions, issuer identity and dates are evaluated at the event time. History events use dedicated identifiers so repeated identical events remain separate. AFFILIATION_REVIEW.REASON is optional. Identifiers are conceptual labels. A weak identifier combines its owner with the partial number. The key for Unit is (Department, Branch); Registration is unique by Hospital and Local reference; Slot is unique by Session and start; Report is versioned by Test Order and version number. Age, bed state and slot availability are calculated.
| Entity | Attribute | Definition | Classification | Presence | Candidate identifier |
|---|---|---|---|---|---|
| Person | Person code | Unique label for Person | Simple / one / stored | Required | Full |
| Person | Full name | Given and family names as supplied | Composite / one / stored | Required | — |
| Person | Contact | Email and phone | Composite / one / stored | Optional | — |
| Person | Address | Street, city and postal details | Composite / one / stored | Optional | — |
| Account | Account code | Unique label for Account | Simple / one / stored | Required | Full |
| Account | Login | Unique sign-in label | Simple / one / stored | Required | Alternate |
| Account | Credential proof | Protected verifier, never a readable password | Simple / one / stored | Required | — |
| Account | Login purpose | Patient, professional or staff context proposed in H1 | Simple / one / stored | Required | — |
| Account | Account state | Whether authentication is enabled | Simple / one / stored | Required | — |
| Patient | Person code | Inherited identity of the same human | Simple / single / inherited | Required | Inherited |
| Patient | Birth date | Patient date of birth | Simple / one / stored | Required | — |
| Patient | Gender | Demographic value reported by the patient | Simple / one / stored | Optional | — |
| Patient | Age | Completed years at the reference date | Simple / one / derived | Computed | — |
| Grant | Grant code | Unique label for Grant | Simple / one / stored | Required | Full |
| Grant | Relationship | Declared family or guardian connection | Simple / one / stored | Required | — |
| Grant | Authority basis | Evidence supporting the grant | Simple / one / stored | Required | — |
| Grant | Verified at | Event time for grant (verified) | Simple / one / stored | Optional | — |
| Grant | Can book | Authority to arrange visits | Simple / one / stored | Required | — |
| Grant | Can read | Explicit right to read authorised clinical material | Simple / one / stored | Required | — |
| Grant | Can manage | Permission to maintain profile details | Simple / one / stored | Required | — |
| Grant | Valid from | First effective instant of the grant or assignment | Simple / one / stored | Required | — |
| Grant | Ends at | End of the interval or authority | Simple / one / stored | Optional | — |
| Health Item | Item code | Unique label for Health Item | Simple / one / stored | Required | Full |
| Health Item | Category | Condition, allergy or current medication | Simple / one / stored | Required | — |
| Health Item | Description | Text describing the finding, item or service | Simple / one / stored | Required | — |
| Health Item | Recorded at | Event time for health item (recorded) | Simple / one / stored | Required | — |
| Health Item | Source | Origin of the information | Simple / one / stored | Required | — |
| Health Item | Verification | Whether a clinician has confirmed the entry | Simple / one / stored | Required | — |
| Notice | Notice code | Unique label for Notice | Simple / one / stored | Required | Full |
| Notice | Event kind | Triggering appointment, account or care event | Simple / one / stored | Required | — |
| Notice | Due at | Event time for notice (due) | Simple / one / stored | Required | — |
| Notice | Read at | Event time for notice (read) | Simple / one / stored | Optional | — |
| Notice | Message | Recipient-safe notification text | Simple / one / stored | Required | — |
| Doctor | Person code | Inherited identity of the same human | Simple / single / inherited | Required | Inherited |
| Doctor | Professional name | Name used for clinical work | Simple / one / stored | Required | — |
| Doctor | Qualifications | Professional credentials held | Simple / many / stored | Optional | — |
| Doctor | Experience | Practitioner’s declared experience | Simple / one / stored | Required | — |
| Doctor | Professional contact | Practice phone and email | Composite / one / stored | Required | — |
| Specialty | Specialty code | Unique label for Specialty | Simple / one / stored | Required | Full |
| Specialty | Title | Public name used in directories | Simple / one / stored | Required | — |
| Practice | Practice code | Unique label for Practice | Simple / one / stored | Required | Full |
| Practice | Title | Public name used in directories | Simple / one / stored | Required | — |
| Practice | Address | Street, city and postal details | Composite / one / stored | Optional | — |
| Affiliation | Affiliation code | Unique label for Affiliation | Simple / one / stored | Required | Full |
| Affiliation | Arrangement | Permanent, contract or visiting | Simple / one / stored | Required | — |
| Affiliation | Requested at | Event time for affiliation (requested) | Simple / one / stored | Required | — |
| Affiliation | Decision | Current request disposition | Simple / one / stored | Required | — |
| Affiliation | Effective from | Start of an approved working arrangement | Simple / one / stored | Optional | — |
| Affiliation | Ends at | End of the interval or authority | Simple / one / stored | Optional | — |
| Affiliation | Review event code | Unique identifier for one review event | Simple / one / stored | Required | Full |
| Affiliation | Review history | Action, reviewer and time; reason may be absent | Composite / many / stored | Optional | — |
| Placement | Placement code | Unique label for Placement | Simple / one / stored | Required | Full |
| Placement | Valid from | First effective instant of the grant or assignment | Simple / one / stored | Required | — |
| Placement | Ends at | End of the interval or authority | Simple / one / stored | Optional | — |
| Hospital | Hospital code | Unique label for Hospital | Simple / one / stored | Required | Full |
| Hospital | Title | Public name used in directories | Simple / one / stored | Required | — |
| Hospital | Official email | Organisation contact mailbox | Simple / one / stored | Required | — |
| Hospital | Contact | Email and phone | Composite / one / stored | Required | — |
| Hospital | Address | Street, city and postal details | Composite / one / stored | Required | — |
| Hospital | Registration details | Institutional registration particulars | Simple / one / stored | Required | — |
| Hospital | State | Active or inactive status | Simple / one / stored | Required | — |
| Hospital | Preferences | Selected alert settings | Simple / many / stored | Optional | — |
| Hospital | Setting event code | Unique identifier for one settings-history event | Simple / one / stored | Required | Full |
| Hospital | Settings history | Changed preference, editor and time | Composite / many / stored | Optional | — |
| Branch | Branch code | Unique label for Branch | Simple / one / stored | Required | Full |
| Branch | Title | Public name used in directories | Simple / one / stored | Required | — |
| Branch | Address | Street, city and postal details | Composite / one / stored | Required | — |
| Branch | Contact | Email and phone | Composite / one / stored | Required | — |
| Branch | State | Active or inactive status | Simple / one / stored | Required | — |
| Department | Department code | Unique label for Department | Simple / one / stored | Required | Full |
| Department | Title | Public name used in directories | Simple / one / stored | Required | — |
| Department | Description | Text describing the finding, item or service | Simple / one / stored | Optional | — |
| Department | State | Active or inactive status | Simple / one / stored | Required | — |
| Unit | Unit code | Unique label for Unit | Simple / one / stored | Required | Full |
| Unit | Service state | Whether this site offers the department | Simple / one / stored | Required | — |
| Staff | Person code | Inherited identity of the same human | Simple / single / inherited | Required | Inherited |
| Staff | Staff number | Unique workforce label, proposed system-wide | Simple / one / stored | Required | Alternate |
| Staff | Work contact | Official staff phone and email | Composite / one / stored | Required | — |
| Staff Duty | Duty code | Unique label for Staff Duty | Simple / one / stored | Required | Full |
| Staff Duty | Role | Assigned administrator or receptionist duty | Simple / one / stored | Required | — |
| Staff Duty | Permissions | Operations permitted by this assignment | Simple / many / stored | Optional | — |
| Staff Duty | Valid from | First effective instant of the grant or assignment | Simple / one / stored | Required | — |
| Staff Duty | Ends at | End of the interval or authority | Simple / one / stored | Optional | — |
| Registration | Registration code | Unique label for Registration | Simple / one / stored | Required | Full |
| Registration | Local reference | Hospital-issued patient number, unique within the hospital | Simple / one / stored | Required | Alternate (with hospital) |
| Registration | Registered at | Event time for registration (registered) | Simple / one / stored | Required | — |
| Session | Session code | Unique label for Session | Simple / one / stored | Required | Full |
| Session | Starts at | Beginning of a work or capacity interval | Simple / one / stored | Required | — |
| Session | Ends at | End of the interval or authority | Simple / one / stored | Required | — |
| Session | Mode | Online or in person | Simple / one / stored | Required | — |
| Session | Slot duration | Length of one offered visit | Simple / one / stored | Required | — |
| Slot | Slot code | Unique label for Slot | Simple / one / stored | Required | Full |
| Slot | Starts at | Beginning of a work or capacity interval; unique within its session | Simple / one / stored | Required | Alternate (with session) |
| Slot | Ends at | End of the interval or authority | Simple / one / stored | Required | — |
| Slot | Availability | Computed from blocks and live claims | Simple / one / derived | Computed | — |
| Block | Block code | Unique label for Block | Simple / one / stored | Required | Full |
| Block | Starts at | Beginning of a work or capacity interval | Simple / one / stored | Required | — |
| Block | Ends at | End of the interval or authority | Simple / one / stored | Required | — |
| Block | Reason | Recorded explanation for the exception | Simple / one / stored | Required | — |
| Block | Recorded by | Person responsible for entering the exception; references Person | Simple / one / stored | Required | — |
| Appointment | Booking reference | Unique label for Appointment | Simple / one / stored | Required | Full |
| Appointment | Confirmed at | Event time for appointment (confirmed) | Simple / one / stored | Required | — |
| Appointment | Outcome | Confirmed, cancelled, replaced, missed or completed | Simple / one / stored | Required | — |
| Appointment | Arrival time | When reception confirmed attendance | Simple / one / stored | Optional | — |
| Appointment | Quoted fee | Agreed amount at confirmation, if known | Simple / one / stored | Optional | — |
| Appointment | Currency | Monetary denomination, normally PKR | Simple / one / stored | Optional | — |
| Change | Request code | Unique label for Change | Simple / one / stored | Required | Full |
| Change | Action | Cancel or move | Simple / one / stored | Required | — |
| Change | Reason | Recorded explanation for the exception | Simple / one / stored | Required | — |
| Change | Requested at | Event time for change (requested) | Simple / one / stored | Required | — |
| Change | Decision | Current request disposition | Simple / one / stored | Required | — |
| Change | Decided at | Event time for change (decided) | Simple / one / stored | Optional | — |
| Change | Response | Patient acceptance or refusal | Simple / one / stored | Optional | — |
| Change | Responded at | Event time for change (responded) | Simple / one / stored | Optional | — |
| Change | Decided by | Authorised decision maker, linked to Person | Simple / one / stored | Optional | — |
| Consultation | Visit code | Unique label for Consultation | Simple / one / stored | Required | Full |
| Consultation | Started at | Event time for consultation (started) | Simple / one / stored | Required | — |
| Consultation | Completed at | Event time for consultation (completed) | Simple / one / stored | Optional | — |
| Consultation | Complaint | Reason given for seeking care | Simple / one / stored | Optional | — |
| Consultation | Symptoms | Reported manifestations of the complaint | Simple / many / stored | Optional | — |
| Consultation | Observations | Practitioner findings at the encounter | Simple / one / stored | Optional | — |
| Consultation | Plan | Agreed course of care | Simple / one / stored | Optional | — |
| Consultation | Follow up | Instructions for a subsequent visit | Simple / one / stored | Optional | — |
| Consultation | Release state | Visibility of signed clinical content | Simple / one / stored | Required | — |
| Consultation | Amendment code | Unique identifier for one amendment event | Simple / one / stored | Required | Full |
| Consultation | Amendments | Correction, author, timestamp and prior version, separately identified per event | Composite / many / stored | Optional | — |
| Diagnosis | Finding code | Unique label for Diagnosis | Simple / one / stored | Required | Full |
| Diagnosis | Description | Text describing the finding, item or service | Simple / one / stored | Required | — |
| Diagnosis | Recorded at | Event time for diagnosis (recorded) | Simple / one / stored | Required | — |
| Prescription | Prescription code | Unique label for Prescription | Simple / one / stored | Required | Full |
| Prescription | Issued at | Event time for prescription (issued) | Simple / one / stored | Required | — |
| Prescription | Release state | Visibility of signed clinical content | Simple / one / stored | Required | — |
| Rx Line | Line number | Number within the owner | Simple / one / stored | Required | Partial |
| Rx Line | Medicine name | Drug wording at issue time | Simple / one / stored | Required | — |
| Rx Line | Dose | Prescribed quantity per use | Simple / one / stored | Required | — |
| Rx Line | Frequency | Prescribed interval between uses | Simple / one / stored | Required | — |
| Rx Line | Duration | Intended course length | Simple / one / stored | Required | — |
| Test Order | Order code | Unique label for Test Order | Simple / one / stored | Required | Full |
| Test Order | Test name | Requested diagnostic investigation | Simple / one / stored | Required | — |
| Test Order | Requested at | Event time for test order (requested) | Simple / one / stored | Required | — |
| Test Order | Order state | Outstanding, reported or cancelled | Simple / one / stored | Required | — |
| Report | Report code | Unique label for Report | Simple / one / stored | Required | Full |
| Report | Version number | Order-local version number | Simple / one / stored | Required | Alternate (with order) |
| Report | Current released | Whether this is the current released result | Simple / one / stored | Required | — |
| Report | Source | Origin of the information | Simple / one / stored | Required | — |
| Report | Result | External findings or document reference | Simple / one / stored | Required | — |
| Report | Received at | Event time for report (received) | Simple / one / stored | Required | — |
| Report | Reviewed at | Event time for report (reviewed) | Simple / one / stored | Optional | — |
| Report | Released at | Event time for report (released) | Simple / one / stored | Optional | — |
| Payment | Receipt reference | Unique label for Payment | Simple / one / stored | Required | Full |
| Payment | Amount | Money actually received | Simple / one / stored | Required | — |
| Payment | Currency | Monetary denomination, normally PKR | Simple / one / stored | Required | — |
| Payment | Received at | Event time for payment (received) | Simple / one / stored | Required | — |
| Payment | Method | Reported receipt channel | Simple / one / stored | Required | — |
| Admission | Stay reference | Unique label for Admission | Simple / one / stored | Required | Full |
| Admission | Admitted at | Event time for admission (admitted) | Simple / one / stored | Required | — |
| Admission | Discharged at | Event time for admission (discharged) | Simple / one / stored | Optional | — |
| Ward | Ward code | Unique label for Ward | Simple / one / stored | Required | Full |
| Ward | Title | Public name used in directories | Simple / one / stored | Required | — |
| Ward | Ward type | General or ICU | Simple / one / stored | Required | — |
| Bed | Bed number | Number within the owner | Simple / one / stored | Required | Partial |
| Bed | Occupancy state | Computed from active bed intervals | Simple / one / derived | Computed | — |
| Occupancy | Movement code | Identity of one occupancy interval | Simple / one / stored | Required | Full |
| Occupancy | Entered at | Event time for occupancy (entered) | Simple / one / stored | Required | — |
| Occupancy | Exited at | Event time for occupancy (exited) | Simple / one / stored | Optional | — |
| Change Slot | Accepted at | Event time when the patient accepted this offered slot | Simple / one / stored | Optional | — |
