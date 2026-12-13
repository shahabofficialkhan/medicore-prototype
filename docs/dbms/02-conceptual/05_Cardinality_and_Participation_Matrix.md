# 05  Multiplicity and participation
Read A→B as the number of B instances allowed for one A. Endpoint labels sit beside the subject in the diagram. Star denotes an unbounded maximum. Counts include history. A minimum of one gives total participation. Participation alone does not express an upper bound. Unspecified minima are approved modelling assumptions, especially H2–H6.
## Cardinality matrix

| ID | A / B | A→B | B→A | Reason |
|---|---|---|---|---|
| R01 | Person / Account | 0..* | 1..1 | Dependents may lack a login. Each login identifies one human. |
| R02 | Person / Notice | 0..* | 1..1 | A person may receive many alerts. Each copy has one recipient. |
| R03 | Notice / Appointment | 0..1 | 0..* | Account alerts need no booking. One booking can trigger many notices. |
| R04 | Person / Grant | 0..* | 1..1 | Each mandate names one delegate. Most people need none. |
| R05 | Patient / Grant | 0..* | 1..1 | Each mandate protects one patient, who can have several delegates. |
| R06 | Patient / Health Item | 0..* | 1..1 | Items are optional and patient specific. |
| R07 | Patient / Registration | 0..* | 1..1 | An independent visitor may have no registration. Each enrolment identifies one patient. |
| R08 | Hospital / Registration | 0..* | 1..1 | Each local enrolment is issued by one hospital. A new hospital can have none. |
| R09 | Doctor / Affiliation | 0..* | 1..1 | Independent doctors need no request. Each request concerns one doctor. |
| R10 | Hospital / Affiliation | 0..* | 1..1 | Only the target hospital can approve. It may receive many requests or none. |
| R11 | Doctor / Practice | 0..* | 1..1 | One owner per independent practice is proposed. Hospital-only doctors need none. |
| R12 | Affiliation / Placement | 0..* | 1..1 | A pending term has no placements. Each assignment uses one approved term. |
| R13 | Unit / Placement | 0..* | 1..1 | One placement serves one branch service. Services may be unstaffed. |
| R14 | Doctor / Session | 0..* | 1..1 | Every offered session has one responsible doctor. A new doctor need not publish. |
| R15 | Session / Practice | 0..1 | 0..* | Only independent sessions use a practice. A practice can host many dates. |
| R16 | Session / Placement | 0..1 | 0..* | Only hospital sessions use a placement. A placement may have no calendar yet. |
| R17 | Session / Slot | 0..* (draft); 1..* (published) | 1..1 | Draft sessions may have no slots; publication requires at least one. Every slot belongs to exactly one session. |
| R18 | Department / Unit | 0..* | 1..1 | One service is for one department. A department may precede site rollout. |
| R19 | Doctor / Specialty | 0..* | 0..* | A draft profile and an unused specialty can both stand alone. Multiple disciplines can be shared. |
| R20 | Hospital / Department | 0..* | 1..1 | Each department is hospital-specific. Setup can precede department creation. |
| R21 | Hospital / Branch | 0..* | 1..1 | Branches require one owner. Zero during setup is proposed. |
| R22 | Branch / Unit | 0..* | 1..1 | Each service has one location. A branch can introduce multiple departments over time. |
| R23 | Hospital / Staff Duty | 0..* | 1..1 | Each duty has one authorising organisation. An organisation may be in setup. |
| R24 | Staff / Staff Duty | 0..* | 1..1 | Duties may change. Each grant of duties identifies one worker. |
| R25 | Branch / Staff Duty | 0..* | 0..1 | Branch duties name a site. Organisation-wide administrators can omit it. |
| R26 | Doctor / Block | 0..* | 1..1 | A block names one doctor. An uninterrupted calendar has none. |
| R27 | Person / Appointment | 0..* | 1..1 | Each reservation has one maker. A person may arrange many visits. |
| R28 | Patient / Appointment | 0..* | 1..1 | Each reservation names one patient. A patient may have no visits. |
| R29 | Slot / Appointment | 0..* | 1..1 | One time per booking. A released slot retains historical claims but allows only one active claim. |
| R30 | Person / Change | 0..* | 1..1 | A patient, delegate or doctor may initiate many requests. Each has one initiator. |
| R31 | Appointment / Change | 0..* | 1..1 | One original per request. Rejected attempts remain visible. |
| R32 | Change / Appointment | 0..1 | 0..1 | Only an accepted move creates a replacement. It has at most one originating request. |
| R33 | Appointment / Payment | 0..* | 1..1 | An unpaid booking has no receipts. Each receipt applies to one booking under H6. |
| R34 | Appointment / Consultation | 0..1 | 1..1 | Missed visits have no encounter. One booked visit permits at most one encounter. |
| R35 | Doctor / Consultation | 0..* | 1..1 | Each encounter has one treating author. Doctors can have many or none. |
| R36 | Staff / Appointment | 0..* | 0..1 | Each in-person check-in has one responsible worker. Online or future visits have none. |
| R37 | Consultation / Prescription | 0..* | 1..1 | Each prescription belongs to one visit. Treatment may require none. |
| R38 | Prescription / Rx Line | 0..* (draft); 1..* (issued) | 1..1 | Draft prescriptions may have no lines; issue requires at least one. Each line requires its owner. |
| R39 | Consultation / Diagnosis | 0..* | 1..1 | One finding belongs to one consultation. Several or no findings may be recorded. |
| R40 | Consultation / Test Order | 0..* | 1..1 | One encounter orders each test. Many visits require none. |
| R41 | Test Order / Report | 0..* | 1..1 | An order may await results or have corrected reports. Each report corresponds to one order. |
| R42 | Patient / Admission | 0..* | 1..1 | One patient per stay. A patient may never be admitted or may return. |
| R43 | Branch / Admission | 0..* | 1..1 | Each stay is at one site. A branch may have no stays. |
| R44 | Branch / Ward | 0..* | 1..1 | Each ward is at one branch. Outpatient sites need no wards. |
| R45 | Ward / Bed | 0..* | 1..1 | A bed number exists within one ward. A ward may await commissioning. |
| R46 | Admission / Occupancy | 1..* | 1..1 | Each admitted stay begins with one assignment and retains all later ones. An interval belongs to one stay. |
| R47 | Bed / Occupancy | 0..* | 1..1 | A bed may never be used. One interval occupies exactly one bed. |
| R48 | Doctor / Occupancy | 0..* | 1..1 | One doctor takes responsibility for each placement or transfer. Some have no inpatient duties. |
| R49 | Doctor / Admission | 0..* | 0..1 | A stay may still be open. One responsible doctor closes it and may close other stays. |
| R50 | Change / Slot | 0..* | 0..* | One change can offer multiple alternatives. Offering does not reserve a slot. |
| R51 | Person / Change | 0..* | 0..1 | A proposal may await one patient response. A delegate must have authority. |
| R52 | Notice / Affiliation | 0..1 | 0..* | A professional alert may reference one affiliation. Some requests need no notice until reviewed. |
| R53 | Staff / Affiliation | 0..* | 0..1 | A pending term lacks a deciding reviewer. One responsible administrator records the latest decision. |
| R54 | Person / Health Item | 0..* | 0..1 | An optional reporter can supply many health items. External source material need not have a local submitter. |

## Participation matrix

| ID | A / B | A | B | Rule | Rationale for both ends |
|---|---|---|---|---|---|
| R01 | Person / Account | Partial | Total | A01 | Dependents may lack a login. Each login identifies one human. |
| R02 | Person / Notice | Partial | Total | A10 | A person may receive many alerts. Each copy has one recipient. |
| R03 | Notice / Appointment | Partial | Partial | U3 | Account alerts need no booking. One booking can trigger many notices. |
| R04 | Person / Grant | Partial | Total | U1 | Each mandate names one delegate. Most people need none. |
| R05 | Patient / Grant | Partial | Total | A02 U1 | Each mandate protects one patient, who can have several delegates. |
| R06 | Patient / Health Item | Partial | Total | U4 | Items are optional and patient specific. |
| R07 | Patient / Registration | Partial | Total | A05 | An independent visitor may have no registration. Each enrolment identifies one patient. |
| R08 | Hospital / Registration | Partial | Total | A05 | Each local enrolment is issued by one hospital. A new hospital can have none. |
| R09 | Doctor / Affiliation | Partial | Total | A04 | Independent doctors need no request. Each request concerns one doctor. |
| R10 | Hospital / Affiliation | Partial | Total | A04 | Only the target hospital can approve. It may receive many requests or none. |
| R11 | Doctor / Practice | Partial | Total | A04 | One owner per independent practice is proposed. Hospital-only doctors need none. |
| R12 | Affiliation / Placement | Partial | Total | U2 | A pending term has no placements. Each assignment uses one approved term. |
| R13 | Unit / Placement | Partial | Total | A03 | One placement serves one branch service. Services may be unstaffed. |
| R14 | Doctor / Session | Partial | Total | A06 | Every offered session has one responsible doctor. A new doctor need not publish. |
| R15 | Session / Practice | Partial | Partial | A04 | Only independent sessions use a practice. A practice can host many dates. |
| R16 | Session / Placement | Partial | Partial | A04 | Only hospital sessions use a placement. A placement may have no calendar yet. |
| R17 | Session / Slot | Partial (draft); total (published) | Total | A06 | Publication requires at least one slot. |
| R18 | Department / Unit | Partial | Total | A03 | One service is for one department. A department may precede site rollout. |
| R19 | Doctor / Specialty | Partial | Partial | A03 | A draft profile and an unused specialty can both stand alone. Multiple disciplines can be shared. |
| R20 | Hospital / Department | Partial | Total | A03 | Each department is hospital-specific. Setup can precede department creation. |
| R21 | Hospital / Branch | Partial | Total | A03 | Branches require one owner. Zero during setup is proposed. |
| R22 | Branch / Unit | Partial | Total | A03 | Each service has one location. A branch can introduce multiple departments over time. |
| R23 | Hospital / Staff Duty | Partial | Total | A05 | Each duty has one authorising organisation. An organisation may be in setup. |
| R24 | Staff / Staff Duty | Partial | Total | A05 | Duties may change. Each grant of duties identifies one worker. |
| R25 | Branch / Staff Duty | Partial | Partial | A05 | Branch duties name a site. Organisation-wide administrators can omit it. |
| R26 | Doctor / Block | Partial | Total | A06 | A block names one doctor. An uninterrupted calendar has none. |
| R27 | Person / Appointment | Partial | Total | A01 | Each reservation has one maker. A person may arrange many visits. |
| R28 | Patient / Appointment | Partial | Total | A01 | Each reservation names one patient. A patient may have no visits. |
| R29 | Slot / Appointment | Partial | Total | A06 A08 | One time per booking. A released slot retains historical claims but allows only one active claim. |
| R30 | Person / Change | Partial | Total | U3 | A patient, delegate or doctor may initiate many requests. Each has one initiator. |
| R31 | Appointment / Change | Partial | Total | A08 | One original per request. Rejected attempts remain visible. |
| R32 | Change / Appointment | Partial | Partial | U3 | Only an accepted move creates a replacement. It has at most one originating request. |
| R33 | Appointment / Payment | Partial | Total | U5 | An unpaid booking has no receipts. Each receipt applies to one booking under H6. |
| R34 | Appointment / Consultation | Partial | Total | A07 | Missed visits have no encounter. One booked visit permits at most one encounter. |
| R35 | Doctor / Consultation | Partial | Total | U4 | Each encounter has one treating author. Doctors can have many or none. |
| R36 | Staff / Appointment | Partial | Partial | A05 | Each in-person check-in has one responsible worker. Online or future visits have none. |
| R37 | Consultation / Prescription | Partial | Total | U4 | Each prescription belongs to one visit. Treatment may require none. |
| R38 | Prescription / Rx Line | Partial (draft); total (issued) | Total | U4 | Issue requires at least one line. |
| R39 | Consultation / Diagnosis | Partial | Total | U4 | One finding belongs to one consultation. Several or no findings may be recorded. |
| R40 | Consultation / Test Order | Partial | Total | U4 | One encounter orders each test. Many visits require none. |
| R41 | Test Order / Report | Partial | Total | U4 | An order may await results or have corrected reports. Each report corresponds to one order. |
| R42 | Patient / Admission | Partial | Total | A09 | One patient per stay. A patient may never be admitted or may return. |
| R43 | Branch / Admission | Partial | Total | A09 | Each stay is at one site. A branch may have no stays. |
| R44 | Branch / Ward | Partial | Total | A09 | Each ward is at one branch. Outpatient sites need no wards. |
| R45 | Ward / Bed | Partial | Total | A09 | A bed number exists within one ward. A ward may await commissioning. |
| R46 | Admission / Occupancy | Total | Total | A09 | Each admitted stay begins with one assignment and retains all later ones. An interval belongs to one stay. |
| R47 | Bed / Occupancy | Partial | Total | A09 | A bed may never be used. One interval occupies exactly one bed. |
| R48 | Doctor / Occupancy | Partial | Total | A09 | One doctor takes responsibility for each placement or transfer. Some have no inpatient duties. |
| R49 | Doctor / Admission | Partial | Partial | A09 | A stay may still be open. One responsible doctor closes it and may close other stays. |
| R50 | Change / Slot | Partial | Partial | U3 | One change can offer multiple alternatives. Offering does not reserve a slot. |
| R51 | Person / Change | Partial | Partial | U3 | A proposal may await one patient response. A delegate must have authority. |
| R52 | Notice / Affiliation | Partial | Partial | A04 | A professional alert may reference one affiliation. Some requests need no notice until reviewed. |
| R53 | Staff / Affiliation | Partial | Partial | A05 | A pending term lacks a deciding reviewer. One responsible administrator records the latest decision. |
| R54 | Person / Health Item | Partial | Partial | U4 | An optional reporter can supply many health items. External source material need not have a local submitter. |
