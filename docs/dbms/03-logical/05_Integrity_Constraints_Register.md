# 05 Integrity rules

The register has 39 numbered rule groups. These group recurring obligations. The concrete key inventory is 43 primary keys, 66 foreign keys, three alternate keys, one additional unique-if-present successor and 199 mandatory attribute occurrences including primary keys. Counts overlap and must not be added. Constraint classes indicate the principal mechanism. No physical enforcement strategy is selected.

| ID | Class | Scope | Rule | Why or boundary |
|---|---|---|---|---|
| C01 | PK | All 43 relations | Each listed primary key determines exactly one row. All its parts are required. A duplicate pair fails even on a bridge. | Identity within one relation |
| C02 | FK | F01–F66 | A present reference must match the entire named parent key. Preserve historical references when a user, site or schedule becomes inactive. | Parent existence, not lifecycle |
| C03 | Unique | ACCOUNT, STAFF, CONSULTATION | Login, staff number and consultation booking reference are three separate alternate keys. Two encounters for one booking fail R34. | Required and individually unique |
| C04 | Unique | CHANGE • R32 | Each supplied replacement reference occurs at most once. Multiple pending requests may lack a replacement. | Conditional uniqueness, not an alternate key |
| C05 | NOT NULL | All signatures | Every unmarked attribute is mandatory. Optional composites follow the component convention in L2. A multivalue cannot use a blank child as an empty set. | See schema for exact field list |
| C06 | Cross-relation | R17, R38, R46 | A published session has a slot, an issued prescription has a line and a stay has an initial occupancy. Reject deletion of the last required child. | A child FK does not enforce a parent minimum |
| C07 | Service | A01, A02, U1 | If booker and patient person codes match, use self authority. Otherwise require a current grant for that delegate and patient permitting booking. Verify guardian authority for minors. | Actor, date and action determine access |
| C08 | Service | U1, A10 | Check separate rights to manage, book and read. Require explicit adult clinical access. Expiry or revocation blocks the next action. Guests only retrieve verified receipts. | Identity matching and purpose cannot follow from kinship |
| C09 | Temporal | GRANT, STAFF_DUTY, PLACEMENT, AFFILIATION | An end, if known, follows the start. Approved terms need effective dates. Never use future, expired or unverified authority. | Local ordering plus access-time checks |
| C10 | Cross-relation | A05, H1–H2 | Match the acting profile and an active purpose-specific login to the person. A dependent need not have a login. Check duty scope before a staff action. | Membership alone gives no authority |
| C11 | Cross-relation | A03, A05 | A Unit’s branch and department belong to the same hospital. Every specified duty branch belongs to its authorising organisation. Reception requires a branch. | Compare two parent paths |
| C12 | Cross-relation | A04, U2 | Only an authorised reviewer for the target hospital may approve an affiliation. Preserve actions. Publication requires that hospital’s approval. | Review staff FK alone cannot check scope |
| C13 | Temporal | U2 | Per doctor, reject intersecting effective periods of approved permanent terms across all hospitals. Additional visiting and contract terms require their own approvals. | Compare periods across rows, including open ends |
| C14 | Cross-relation | R12–13, U2 | The unit and affiliation on a placement must share the same hospital. Placement dates must fit inside the approved term. | Follow Unit to Branch and compare the term |
| C15 | Domain / CHECK | R15–16 | Exactly one of practice and placement is present per session. Each may be absent separately. Neither or both is invalid. | Single row exclusive choice |
| C16 | Cross-relation | A04, A06 | Session doctor must own the practice or match the placement’s doctor during the session. In-person care needs a physical address. | Different join paths depending on setting |
| C17 | Domain / CHECK | A06 | Session, slot and block must each start before ending. Slot duration is positive. Session mode is online or in person. | Within-row tests |
| C18 | Temporal | A06, FR-16 | Keep slots inside their session. Check the declared duration. Prevent conflicting availability across a doctor’s settings. A block prevents new claims and flags affected visits. | Interval comparison across settings |
| C19 | Temporal | A06, NFR-03 | At most one live booking per slot and no concurrent confirmed visits per doctor, including distinct overlapping slots. Prior cancellations remain retrievable. | A global unique slot reference is too restrictive |
| C20 | Service | NFR-03–04 | Check availability and commit reservation as one operation. With two valid simultaneous claims for one free slot exactly one wins. Roll back failed changes. | Requires coordination of competing actions |
| C21 | Cross-relation | R31–32, U3 | A replacement must differ from the original, be for the same patient and follow a successful move. Rejection, pending action or cancellation cannot produce a successor. | Compare both bookings and request outcome |
| C22 | Cross-relation | A08, U3 | One successful successor per original. Never reach a prior booking by following replacement links. Retain declined attempts. | Conditional uniqueness on the original plus chain traversal |
| C23 | Service | R50–51, U3 | Preserve options and responses. Obtain required acceptance before committing a move. Keep the original if rejected or unsuccessful. Notify the affected patient of cancellation or movement. | An offered slot is not a reservation |
| C24 | Domain / CHECK | CHANGE, NOTICE | For recorded responses retain responder and time. A final decision needs actor and time. Decision and response times cannot precede the request. A read event needs a recipient. | Conditional completeness |
| C25 | Cross-relation | R36, A07 | An arrival uses a check-in worker with the correct duty and a recorded time. A future visit can have neither. Online completion requires no physical arrival. | Check role and location |
| C26 | Cross-relation | R34–35, U4 | Treating doctor must match the booking’s slot and session doctor. The actual patient follows the booking, never the booker. | Two paths must agree |
| C27 | Domain / CHECK | A07 | Completion cannot precede consultation start. Confirmation and arrival alone are not completion. | Compare visit times |
| C28 | Service | A07, H4 | Do not count missed or cancelled bookings as delivered care. Reconcile completed outcome and clinical completion time together. | Coordinated lifecycle updates |
| C29 | Service | U4, B01 | Preserve original clinical content and append attributable corrections. Trace findings, orders and prescriptions to the visit. Publish reports only under authorised release rules. | Clinical release requires context |
| C30 | Cross-relation | U4, H5 | Each report version belongs to exactly one test order. An order can remain pending without a report. A correction keeps the earlier report. | Preserve versions, not just latest result |
| C31 | Domain / CHECK | U5 | A quoted amount requires its currency. Each payment has its own amount, currency and receipt date. | No guessed minimum fee or refund rule |
| C32 | Service | U5, H6 | Group quoted value once per completed appointment by service date. Group actual receipts by received date and currency. Never multiply fees by receipt count. | Separate accounting grains |
| C33 | Cross-relation | A09 | Each bed’s ward belongs to the admission branch. Use the full ward and bed number pair on the interval. | Bed identity alone cannot check the stay’s site |
| C34 | Temporal | A09 | Use positive occupancy periods. A bed cannot be shared concurrently. Each open stay has exactly one current bed. A closed stay has no current bed. | Check overlap in both directions |
| C35 | Temporal | A09 | Start the first interval at admission. Close the old interval when the next starts. Final exit equals discharge. Do not allow gaps or later transfers. | Compare consecutive intervals with their stay |
| C36 | Service | A09, NFR-04 | A failed transfer leaves the old bed occupied. Each move identifies its responsible doctor. Close occupancy with discharge and record the discharging doctor. | Commit movement or discharge as a unit |
| C37 | Service | A10, NFR-02 | Protect credential proofs. Exclude credentials from reports and prevent cross-patient or out-of-scope reads. | Access and credential controls |
| C38 | Service | H7, NFR-07 | Count waiting as checked in without a started visit. Count new patients by first completion with that doctor. Count unique people before joining specialties or lines. | Validate period and aggregation rules |
| C39 | Service | H8, NFR-06–09 | Verify restart retrieval and restore a fictional backup against source counts. Retain amendment evidence. General access logging awaits agreement. | Operational assurance, not demonstrated here |

## Unresolved details

| ID | Topic | Open issue and current treatment |
|---|---|---|
| L1 | History identity | No review, setting-change or amendment sequence was supplied. Use all supplied components per owner as provisional set keys. Identical occurrences collapse. Confirm minimal identifiers, ordering and whether reasons can be absent before implementation. |
| L2 | Composite presence | Follow the source flag for each component provisionally. Confirm single-part names, partial addresses and whether official and contact email differ. No person email or phone is assumed unique. |
| L3 | Scope of uniqueness | Confirm any hospital-local patient number uniqueness, department and branch pair uniqueness or repeated registrations. Only approved candidate identifiers are asserted. |
| L4 | Actor provenance | Recorded by, decided by, reviewer, editor and author are retained as approved scalar evidence. No new global actor FK is inferred. Confirm identity domains and whether separate links are required. R53 still references the latest reviewing staff member. |
| H1 | Account switching | Separate purpose-specific accounts are retained. Decide whether switching contexts in one login is allowed. |
| H2 | Guest and minor verification | Define matching, guardian proof, revocation evidence and authority expiry. No matching by name or phone alone. |
| H3 | General outpatient service | Use a Unit for every hospital session. Decide whether future general OPD can operate without a department. |
| H4 | Visit exceptions | Set acceptance authority, emergency override, no-show deadline and online attendance evidence. Clarify repeated responses within one request, block conflicts and exact active statuses. |
| H5 | Clinical release | Determine handling of unsolicited reports, uploads, correction authority and who can release records. No unsolicited report relation added. |
| H6 | Payments | Define fee timing, prepayment, refund, overpayment and currency policy before calculating balances. |
| H7 | Time and reporting | Confirm day and month boundaries, time conventions and whether intervals use inclusive start and exclusive end. Adjacent transfers must remain possible. |
| H8 | Assurance | Set reviewer, retention and backup targets. A general audit relation remains outside this mapping. |
