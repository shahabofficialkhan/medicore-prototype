# 06 EER mapping

Specialisation is partial and overlapping. A person with no subtype may book. A doctor who receives care has the same identifier in two subtype relations. A professional login cannot infer clinical permission from this fact.

| Strategy | Result | Reason |
|---|---|---|
| Shared supertype with subtype relations | Selected | PERSON holds common facts once. PATIENT, DOCTOR and STAFF each reuse PERSON_CODE as both PK and FK. One subtype row per person per role, no limit across roles. |
| Single wide relation | Rejected | Many role-specific fields would be missing. A single discriminator cannot describe overlap. Multiple flags would need additional consistency checks. |
| Standalone concrete relations | Rejected | Duplicated contacts would drift. A booker without any subtype has no natural home. |
| Account specialisation | Rejected | One dependent can lack credentials. The same doctor can be a patient. Login purpose limits actions independently of personal identity. |

## Weak identifiers

| Link | Weak type | PK | Test |
|---|---|---|---|
| R38 | RX_LINE | PRESCRIPTION_CODE, LINE_NUMBER | An issued prescription must retain at least one line; a draft may have none. Line 1 can occur on different prescriptions. |
| R45 | BED | WARD_CODE, BED_NUMBER | A number may repeat across wards. OCCUPANCY references both parts as a single FK. |

## Independent association identities

| Relation | PK | Links | Lifecycle |
|---|---|---|---|
| GRANT | GRANT_CODE | R04, R05 | Authority for one person over a named patient. Rights change independently of kinship. |
| UNIT | UNIT_CODE | R18, R22 | One department’s service at a branch. It localises assignments and reporting. |
| STAFF_DUTY | DUTY_CODE | R23, R24, R25 | A worker’s scoped responsibility. End dates protect records when access changes. |
| AFFILIATION | AFFILIATION_CODE | R09, R10, R53 | One requested or approved working arrangement. Its term and review survive later employment. |
| PLACEMENT | PLACEMENT_CODE | R12, R13 | Dated assignment of an approved practitioner to a branch service. Supports transfers between sites. |
| CHANGE | REQUEST_CODE | R30, R31, R32, R51 | A request linked to its original booking. It may fail or lead to a replacement. |
| REGISTRATION | REGISTRATION_CODE | R07, R08 | Patient enrolment at a hospital. It can precede any booked care. |
| OCCUPANCY | MOVEMENT_CODE | R46, R47, R48 | Time-bounded bed use within a stay. Adjacent assignments preserve transfer history. |

## Pair-key links

| Relation | PK | Fact |
|---|---|---|
| DOCTOR_SPECIALTY | DOCTOR_CODE, SPECIALTY_CODE | Doctor practises Specialty |
| CHANGE_SLOT | REQUEST_CODE, SLOT_CODE | Change offers Slot |
