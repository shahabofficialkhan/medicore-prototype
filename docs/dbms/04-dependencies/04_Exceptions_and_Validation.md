# Exceptions and validation report

**External review recorded 13 December 2026.** The independent verdict supplied by the owner approved revision `c9b7d6ed56c95abce63ec29addb83429f14f9b15` for normalization. This records the external verdict only. No GitHub approval is claimed. The owner supplied the final independent verdict for PR #16 (`f578ac7`). Normalization is approved through BCNF under the 53-key basis. No decomposition is required. SQL DDL and physical implementation require team authorization and any required formal GitHub approval.

## Reconciled inventory

The corrected logical schema has 43 relations, 249 attribute positions, 43 selected primary keys, 71 foreign-key groups and eight declared alternate keys. The complete minimal candidate-key inventory contains 53 keys, including two OCCUPANCY temporal candidates. The key-generated expanded basis contains 240 single-right-side dependencies. The reduced minimal cover contains 209 dependencies. 6 relations have no nontrivial dependency under this basis.

The inventory preserves the 34 conceptual entity types, 54 business relationships, three inheritance links, 43 logical relations and 66 original foreign-key groups. Five actor foreign-key groups were added. The revised design has 249 attribute positions, 203 required attribute occurrences and 71 foreign-key groups. The FD basis includes the eight declared alternate keys plus two derived temporal keys. The resulting total is 53 candidate-key sets; it is not held to the prior total of 48.

## Unconditional functional dependencies

The unconditional basis contains only key-generated dependencies from the corrected primary and alternate keys. Candidate keys and closures are relation-local. The complete single-attribute minimal cover has 209 rows; see `03_Minimal_Cover.csv`. It is equivalent to the expanded key-generated basis of 240 arrows. The key closure register has 53 candidates.

## Conditional dependencies

| Relation | Rule | Scope and treatment |
|---|---|---|
| CHANGE | REPLACEMENT_REFERENCE → REQUEST_CODE | Only when the nullable replacement reference is present. This is conditional uniqueness, not a whole-relation candidate key. |
| CHANGE | ORIGINAL_REFERENCE → REPLACEMENT_REFERENCE | Only successful moves; rejected or cancelled attempts remain, and multiple attempts may concern one original. |
| APPOINTMENT | SLOT_CODE → BOOKING_REFERENCE | Active claims only. A cancelled booking remains while the slot can be reserved again. |
| AFFILIATION | DOCTOR_CODE → AFFILIATION_CODE | Approved permanent terms active at one fixed instant only. Historical terms and concurrent visiting contracts remain. |
| STAFF_DUTY | BRANCH_CODE → HOSPITAL_CODE | Only where a branch is specified; organisation-wide duties may omit it. |
| SESSION | PRACTICE_CODE → DOCTOR_CODE | Independent-practice sessions only. |
| SESSION | PLACEMENT_CODE → DOCTOR_CODE | Hospital-placement sessions only. |
| SESSION | DOCTOR_CODE, STARTS_AT → SESSION_CODE | Active/bookable sessions only. Historical overlaps are retained. This does not imply all session intervals are mutually exclusive outside that scope. |
| REPORT | ORDER_CODE → REPORT_CODE | Not valid across all report versions. At most one released version per order may be flagged current; the filtered rule is not a candidate key. |

The approved SLOT alternate key `(SESSION_CODE, STARTS_AT)` is unconditional across stored slots. Every slot exactly matches its session’s declared duration. The corresponding slot end time is also determined by the joined session duration. Exact subtraction on the common timeline makes (SESSION_CODE, ENDS_AT) a second SLOT alternate key. SESSION keys remain unchanged.

## Temporal constraints

| Area | Approved constraint | FD consequence |
|---|---|---|
| Scheduling | Active/bookable sessions for a doctor cannot overlap. Historical overlaps are retained. | `(DOCTOR_CODE, STARTS_AT) → SESSION_CODE` remains conditional and excluded from the unconditional key inventory. |
| Slot generation | Slot starts are unique within each session; every slot duration equals its session duration. | `(SESSION_CODE, STARTS_AT)` is a SLOT candidate key. |
| Occupancy | Intervals are positive, half-open `[ENTERED_AT, EXITED_AT)`, and stored to seconds. Stay and bed intervals cannot overlap. | `(STAY_REFERENCE, ENTERED_AT)` and `(WARD_CODE, BED_NUMBER, ENTERED_AT)` each determine the OCCUPANCY row. |
| Transfers | The initial movement begins at admission; each transfer is contiguous; an open stay has exactly one current bed; a bed has at most one active stay; final exit equals discharge. | These are temporal constraints. The two occupancy keys remain valid but do not alone enforce all interval rules. MOVEMENT_CODE remains the selected primary key. |

## Cross-relation checks and lifecycle minima

- A published session must have at least one slot; a draft may have none.
- An issued prescription must have at least one line; a draft may have none.
- A successful replacement must use the slot offered and accepted for that request. CHANGE_SLOT.ACCEPTED_AT records acceptance; at most one offer may be accepted per request. The replacement reference and original-reference rules remain conditional.
- Actor fields EDITOR, REVIEWER, AUTHOR, RECORDED_BY and DECIDED_BY reference PERSON_CODE. DECIDED_BY remains optional. The existing affiliation reviewer staff reference remains unchanged.
- Reports are versioned per test order. `(ORDER_CODE, VERSION_NUMBER)` is alternate key. `IS_CURRENT_RELEASED` marks the current released result; at most one version is current for each order, and a current version must have RELEASED_AT.
- FR-21 vital measurements remain within optional CONSULTATION.OBSERVATIONS for this scope. No new relation was added.
- CHANGE stores one final response per request. No response-history relation was added.

Minimum participation, lifecycle transitions, interval exclusion, accepted-offer validation and joined actor/site checks are constraints or service rules. They are not added as unconditional FDs.

## Key and minimal-cover verification

| Check | Result |
|---|---|
| Relation / attribute inventory | 43 relations, 249 positions reconciled from the corrected schema. |
| Primary and alternate keys | 43 selected PKs and 8 alternate keys cross-checked against the key register. |
| Candidate-key enumeration | 53 minimal candidate keys independently enumerated; every closure covers its relation. |
| Composite-key minimality | Every component removal yields a smaller closure, including both OCCUPANCY temporal candidates and all bridge keys. |
| Expanded FD basis | 240 key-generated single-RHS dependencies reconstructed. |
| Reduced cover | 209 dependencies; no extraneous LHS attribute and no redundant dependency found. |
| Equivalence | Expanded set and reduced cover mutually imply one another within each relation. |
| Separations | Conditional FDs, temporal constraints, cross-relation checks and joins remain outside the unconditional FD cover. |
| Normalization | External FD approval recorded. See PR #16 for the approved normalization analysis. |

## Change log

| Area | Change |
|---|---|
| T15, T23, T33 | Added dedicated history event identifiers; made review reason optional. |
| UNIT, REGISTRATION | Approved composite alternate keys and added corresponding FDs. |
| SLOT, SESSION | Added session-start and session-end alternate keys; exact slot duration; active-only doctor overlap policy. |
| CHANGE / CHANGE_SLOT | Confirmed one final response per request; added accepted-offer timestamp and replacement consistency rule. |
| REPORT | Added per-order version number and current released-result marker. |
| OCCUPANCY | Specified half-open second-precision intervals, no gaps, no overlaps and current-bed rules; retained MOVEMENT_CODE PK. |
| Actor references | Added five optional/required PERSON foreign-key groups F67–F71. |
| Vitals | Kept the existing OBSERVATIONS field; no relation added. |
| Mathematics | Recomputed candidate keys, closures and minimal cover; prior totals are superseded. |

## Post-review retest · 13 December 2026

All 43 signatures agree with the schema. The 71 FK groups match target PKs. Exhaustive subset enumeration recovered 53 keys. All closures and 69 removal checks passed. The 240 expanded dependencies and 209 cover dependencies imply each other. Zero redundant rules or extraneous determinant attributes were found. FD209 recovers STARTS_AT from session and end. EX240 follows via FD120. The external approval applies to the earlier revision only.
