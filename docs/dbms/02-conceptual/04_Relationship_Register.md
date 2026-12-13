# 04  Relationship register
Read left to right. Each row represents a binary fact, including the two identifying edges. A dash means no associative participant. Association attributes are listed once on the named participant in 03. Other edges carry no independent attributes. The optional check-in has arrival time on Appointment because one arrival is assumed. Central decisions are documented in 06.
No recursive edge is needed. A Change links the original and possible successor in different roles. The booking fact involves maker, recipient and time jointly. Appointment reifies that fact because it has a reference and an independent history. A separate ternary diamond would duplicate it. Attribution to doctor follows Slot → Session → Doctor. Repeated end labels in the drawings denote the same type. Inheritance is counted separately.

| ID | A | Verb | B | Kind | Association | Requirements | Rule | Meaning and reason |
|---|---|---|---|---|---|---|---|---|
| R01 | Person | holds | Account | Binary | — | FR-01, FR-31 | A01 | Dependents may lack a login. Each login identifies one human. |
| R02 | Person | receives | Notice | Binary | — | FR-12, FR-24 | A10 | A person may receive many alerts. Each copy has one recipient. |
| R03 | Notice | concerns | Appointment | Binary | — | FR-12, FR-18 | U3 | Account alerts need no booking. One booking can trigger many notices. |
| R04 | Person | receives rights | Grant | Binary | Grant | FR-03, FR-05 | U1 | Each mandate names one delegate. Most people need none. |
| R05 | Patient | is subject of | Grant | Binary | Grant | FR-04, FR-05 | A02 U1 | Each mandate protects one patient, who can have several delegates. |
| R06 | Patient | has | Health Item | Binary | — | FR-11, FR-19 | U4 | Items are optional and patient specific. |
| R07 | Patient | enrols via | Registration | Binary | Registration | FR-32 | A05 | An independent visitor may have no registration. Each enrolment identifies one patient. |
| R08 | Hospital | records | Registration | Binary | Registration | FR-32 | A05 | Each local enrolment is issued by one hospital. A new hospital can have none. |
| R09 | Doctor | requests | Affiliation | Binary | Affiliation | FR-14, FR-29 | A04 | Independent doctors need no request. Each request concerns one doctor. |
| R10 | Hospital | reviews | Affiliation | Binary | Affiliation | FR-29 | A04 | Only the target hospital can approve. It may receive many requests or none. |
| R11 | Doctor | runs | Practice | Binary | — | FR-14 | A04 | One owner per independent practice is proposed. Hospital-only doctors need none. |
| R12 | Affiliation | permits | Placement | Binary | Affiliation, Placement | FR-30 | U2 | A pending term has no placements. Each assignment uses one approved term. |
| R13 | Unit | hosts | Placement | Binary | Unit, Placement | FR-28, FR-30 | A03 | One placement serves one branch service. Services may be unstaffed. |
| R14 | Doctor | publishes | Session | Binary | — | FR-15 | A06 | Every offered session has one responsible doctor. A new doctor need not publish. |
| R15 | Session | uses | Practice | Binary | — | FR-14, FR-15 | A04 | Only independent sessions use a practice. A practice can host many dates. |
| R16 | Session | uses | Placement | Binary | Placement | FR-15, FR-30 | A04 | Only hospital sessions use a placement. A placement may have no calendar yet. |
| R17 | Session | contains | Slot | Binary | — | FR-15 | A06 | A draft session may have no slots; a published session must offer at least one. Each slot belongs to exactly one session. |
| R18 | Department | operates via | Unit | Binary | Unit | FR-28 | A03 | One service is for one department. A department may precede site rollout. |
| R19 | Doctor | practises | Specialty | Binary | — | FR-06, FR-13 | A03 | A draft profile and an unused specialty can both stand alone. Multiple disciplines can be shared. |
| R20 | Hospital | owns | Department | Binary | — | FR-28 | A03 | Each department is hospital-specific. Setup can precede department creation. |
| R21 | Hospital | owns | Branch | Binary | — | FR-27 | A03 | Branches require one owner. Zero during setup is proposed. |
| R22 | Branch | offers | Unit | Binary | Unit | FR-28 | A03 | Each service has one location. A branch can introduce multiple departments over time. |
| R23 | Hospital | authorises | Staff Duty | Binary | Staff Duty | FR-31 | A05 | Each duty has one authorising organisation. An organisation may be in setup. |
| R24 | Staff | performs | Staff Duty | Binary | Staff Duty | FR-31 | A05 | Duties may change. Each grant of duties identifies one worker. |
| R25 | Branch | limits | Staff Duty | Binary | Staff Duty | FR-31 | A05 | Branch duties name a site. Organisation-wide administrators can omit it. |
| R26 | Doctor | declares | Block | Binary | — | FR-16 | A06 | A block names one doctor. An uninterrupted calendar has none. |
| R27 | Person | books | Appointment | Binary | — | FR-07 | A01 | Each reservation has one maker. A person may arrange many visits. |
| R28 | Patient | receives | Appointment | Binary | — | FR-07 | A01 | Each reservation names one patient. A patient may have no visits. |
| R29 | Slot | reserved by | Appointment | Binary | — | FR-07, FR-09 | A06 A08 | One time per booking. A released slot retains historical claims but allows only one active claim. |
| R30 | Person | requests | Change | Binary | Change | FR-09, FR-18 | U3 | A patient, delegate or doctor may initiate many requests. Each has one initiator. |
| R31 | Appointment | anchors | Change | Binary | Change | FR-09, FR-18 | A08 | One original per request. Rejected attempts remain visible. |
| R32 | Change | creates | Appointment | Binary | Change | FR-18 | U3 | Only an accepted move creates a replacement. It has at most one originating request. |
| R33 | Appointment | has receipt | Payment | Binary | — | FR-25 | U5 | An unpaid booking has no receipts. Each receipt applies to one booking under H6. |
| R34 | Appointment | leads to | Consultation | Binary | — | FR-20 | A07 | Missed visits have no encounter. One booked visit permits at most one encounter. |
| R35 | Doctor | conducts | Consultation | Binary | — | FR-20 | U4 | Each encounter has one treating author. Doctors can have many or none. |
| R36 | Staff | checks in | Appointment | Binary | — | FR-33 | A05 | Each in-person check-in has one responsible worker. Online or future visits have none. |
| R37 | Consultation | issues | Prescription | Binary | — | FR-22 | U4 | Each prescription belongs to one visit. Treatment may require none. |
| R38 | Prescription | identifies | Rx Line | Identifying | — | FR-22 | U4 | A draft prescription may have no lines; an issued prescription must have at least one. Each line requires its owner. |
| R39 | Consultation | records | Diagnosis | Binary | — | FR-21 | U4 | One finding belongs to one consultation. Several or no findings may be recorded. |
| R40 | Consultation | orders | Test Order | Binary | — | FR-22 | U4 | One encounter orders each test. Many visits require none. |
| R41 | Test Order | returns | Report | Binary | — | FR-22 | U4 | An order may await results or have corrected reports. Each report corresponds to one order. |
| R42 | Patient | undergoes | Admission | Binary | — | FR-38 | A09 | One patient per stay. A patient may never be admitted or may return. |
| R43 | Branch | admits | Admission | Binary | — | FR-38 | A09 | Each stay is at one site. A branch may have no stays. |
| R44 | Branch | contains | Ward | Binary | — | FR-39 | A09 | Each ward is at one branch. Outpatient sites need no wards. |
| R45 | Ward | identifies | Bed | Identifying | — | FR-39 | A09 | A bed number exists within one ward. A ward may await commissioning. |
| R46 | Admission | spans | Occupancy | Binary | Occupancy | FR-38, FR-40 | A09 | Each admitted stay begins with one assignment and retains all later ones. An interval belongs to one stay. |
| R47 | Bed | houses | Occupancy | Binary | Occupancy | FR-40 | A09 | A bed may never be used. One interval occupies exactly one bed. |
| R48 | Doctor | directs | Occupancy | Binary | Occupancy | FR-38, FR-40 | A09 | One doctor takes responsibility for each placement or transfer. Some have no inpatient duties. |
| R49 | Doctor | discharges | Admission | Binary | — | FR-41 | A09 | A stay may still be open. One responsible doctor closes it and may close other stays. |
| R50 | Change | offers | Slot | Binary | Change | FR-09, FR-18 | U3 | One change can offer multiple alternatives. Offering does not reserve a slot. |
| R51 | Person | responds to | Change | Binary | Change | FR-09, FR-18 | U3 | A proposal may await one patient response. A delegate must have authority. |
| R52 | Notice | concerns | Affiliation | Binary | Affiliation | FR-24 | A04 | A professional alert may reference one affiliation. Some requests need no notice until reviewed. |
| R53 | Staff | reviews | Affiliation | Binary | Affiliation | FR-29 | A05 | A pending term lacks a deciding reviewer. One responsible administrator records the latest decision. |
| R54 | Person | submits | Health Item | Binary | — | FR-11 | U4 | An optional reporter can supply many health items. External source material need not have a local submitter. |
