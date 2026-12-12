# 09 Logical design validation

43 relations • 43 primary keys • 66 foreign keys • 2 pair-key links • 7 collection relations • 8 retained associative entities • 2 weak mappings • 3 subtype relations. All 34 types and 54 business links have a disposition. Three history keys are provisional. The approved conceptual model is unchanged.

The register has 39 numbered rule groups. These group recurring obligations. The concrete key inventory is 43 primary keys, 66 foreign keys, three alternate keys, one additional unique-if-present successor and 199 mandatory attribute occurrences including primary keys. Counts overlap and must not be added. Constraint classes indicate the principal mechanism. No physical enforcement strategy is selected.

| Check | Result | Evidence or limit |
|---|---|---|
| Baseline | Pass | Approved standalone and archived report bytes match. Core report tables agree with the approved attribute, relationship and participation registers. |
| Entities | Pass | 21 strong + 8 associative + 2 weak + 3 inherited = 34 source types. Two bridges and seven collections give 43 relations. |
| Attribute coverage | Pass | 160 source occurrences traced. Three calculated measures excluded from storage. Composite expansions and role references yield 243 attribute positions. |
| Primary keys | Review L1 | 43 non-empty keys. Mandatory components checked. Event key minimality is not proven. |
| References | Pass | 66 FK groups target complete existing primary keys. F65 contains two parts. It is one constraint, not two. |
| Cardinality | Pass | 48 ordinary 1:N, two identifying 1:N, two 1:1 and two M:N links. All 54 checked against approved minima and maxima. C06 carries reverse minimums. |
| Participation | Pass | All 108 end minima agree with the participation matrix. Optional parent references remain nullable. Mandatory link rows require both ends. |
| Inheritance | Pass | Each subtype key also targets PERSON. Presence in one subtype does not require or prevent another. |
| Weak identity | Pass | BED and RX_LINE include the approved owner and local number. Bed 04 is distinguishable in two wards. |
| Patient scenario | Walkthrough | If the booker is not the patient, a current grant controls booking. A booking-only delegate cannot read a chart. |
| Change scenario | Walkthrough | A rejected offer retains its request and no successor. An accepted move links a new booking and does not erase the prior claim. |
| IPD scenario | Walkthrough | Two transfers produce three intervals for one stay. An unavailable destination must leave the first assignment unchanged. |
| Scope | Pending review | 51 requirement dispositions, including nine non-functional items. No runtime concurrency, credential, backup or recovery tests are asserted. No normal form is certified. |

## Twelve review topics
H1–H8 retain only questions left open by approval. L1–L4 are mapping clarifications. They do not reopen the approved conceptual model.

| ID | Topic | Current position |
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
