# Functional-dependency correction decisions

**Decision status:** Approved by Muhammad Shahab on 13 December 2026 for the corrected analysis. Independent review is still required. This approval does not authorize normalization or SQL implementation.

| Review item | Approved decision | Model consequence |
|---|---|---|
| B-01 history identity | Preserve identical events separately with dedicated identifiers. Make AFFILIATION_REVIEW.REASON optional. | Replace the three composite working keys with SETTING_EVENT_CODE, REVIEW_EVENT_CODE and AMENDMENT_CODE. Add the actor FKs recorded under L4. |
| B-02 scheduling | Prohibit overlapping active/bookable sessions per doctor. Preserve historical overlaps. Each stored session-start pair identifies a slot, and every slot duration exactly equals the session duration. | Add (SESSION_CODE, STARTS_AT) as SLOT alternate key. Keep doctor/start session uniqueness conditional on active/bookable sessions. |
| B-03 uniqueness | UNIT is unique by department and branch. REGISTRATION is unique by hospital and local reference. | Add both alternate keys and their FDs. |
| B-04 change response | One final response per request. | Keep response fields in CHANGE; do not add response-history relation. |
| B-05 occupancy | Positive, half-open intervals at second precision. No overlaps or gaps during a stay; exactly one current bed per open stay; at most one active stay per bed. | Retain MOVEMENT_CODE as PK and revalidate both temporal candidate keys. |
| B-06 vital measurements | Existing optional OBSERVATIONS remains sufficient for this academic scope. | No new vital-measurement relation or entity. |
| L4 actor references | EDITOR, REVIEWER, AUTHOR, RECORDED_BY and DECIDED_BY reference PERSON_CODE; DECIDED_BY remains optional. | Add F67–F71. Existing F29 affiliation reviewer staff reference remains. |
| R17/R38 lifecycle minima | Published sessions need a slot; issued prescriptions need a line. Drafts may have none. | Enforce minimum participation at lifecycle transition; do not infer an FD from the minima. |
| C21/C23 replacement | A successful replacement must use the offered slot accepted for that change request. At most one offered slot may be accepted. | Add optional ACCEPTED_AT to CHANGE_SLOT and validate the replacement against that accepted slot. |
| REPORT versions | Use an order-local VERSION_NUMBER and mark at most one released version current. | Add (ORDER_CODE, VERSION_NUMBER) as an alternate key and IS_CURRENT_RELEASED. Preserve ORDER_CODE → REPORT_CODE as unsupported globally. |

## Decisions not converted into unconditional dependencies

Cancelled appointments continue to permit later reuse of their slot, so SLOT_CODE → BOOKING_REFERENCE applies only to active claims. Replacement references remain nullable and conditional. Historical affiliations remain distinct from active permanent terms. Session overlap is restricted to active/bookable sessions; historical overlap is preserved. The accepted-offer check and report-current rule are constraints over related or filtered rows, not unconditional FDs.
