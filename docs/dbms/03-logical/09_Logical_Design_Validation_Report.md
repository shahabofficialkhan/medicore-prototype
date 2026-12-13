# 09 Logical design validation

43 relations • 43 primary keys • 71 foreign keys • 2 pair-key links • 7 collection relations • 8 retained associative entities • 2 weak mappings • 3 subtype relations. All 34 types and 54 business links remain. The corrected model adds no entity or relationship. **External review recorded 13 December 2026.** The independent verdict supplied by the owner approved revision `c9b7d6ed56c95abce63ec29addb83429f14f9b15` for normalization. This records the external verdict only. No GitHub approval is claimed. The owner supplied the final independent verdict for PR #16 (`f578ac7`). Normalization is approved through BCNF under the 53-key basis. No decomposition is required. SQL DDL and physical implementation require team authorization and any required formal GitHub approval.

The register has 41 numbered rule groups. These group recurring obligations. The concrete key inventory is 43 primary keys, 71 foreign keys, eight alternate keys, three conditional uniqueness rules and 203 mandatory attribute occurrences including primary keys. Counts overlap and must not be added. Constraint classes indicate the principal mechanism. No physical enforcement strategy is selected.

| Check | Result | Evidence or limit |
|---|---|---|
| Baseline | Pass | Approved standalone and archived report bytes match. Core report tables agree with the approved attribute, relationship and participation registers. |
| Entities | Pass | 21 strong + 8 associative + 2 weak + 3 inherited = 34 source types. Two bridges and seven collections give 43 relations. |
| Attribute coverage | Pass | 160 source occurrences traced. Three calculated measures excluded from storage. Composite expansions and role references yield 249 attribute positions. |
| Primary keys | Pass for stated decisions | 43 non-empty selected keys. History event IDs distinguish repeated occurrences. Candidate-key minimality is recomputed in the FD package. |
| References | Pass for corrected register | 71 FK groups target complete existing primary keys. F65 contains two parts. Actor references F67-F71 target PERSON. |
| Cardinality | Pass | 48 ordinary 1:N, two identifying 1:N, two 1:1 and two M:N links. All 54 checked against approved minima and maxima. C06 carries reverse minimums. |
| Participation | Pass | All 108 end minima agree with the participation matrix. Optional parent references remain nullable. Mandatory link rows require both ends. |
| Inheritance | Pass | Each subtype key also targets PERSON. Presence in one subtype does not require or prevent another. |
| Weak identity | Pass | BED and RX_LINE include the approved owner and local number. Bed 04 is distinguishable in two wards. |
| Patient scenario | Walkthrough | If the booker is not the patient, a current grant controls booking. A booking-only delegate cannot read a chart. |
| Change scenario | Walkthrough | A rejected offer retains its request and no successor. An accepted move links a new booking and does not erase the prior claim. |
| IPD scenario | Walkthrough | Two transfers produce three intervals for one stay. An unavailable destination must leave the first assignment unchanged. |
| Scope | Pending review | 51 requirement dispositions, including nine non-functional items. No runtime concurrency, credential, backup or recovery tests are asserted. Normalization was reviewed separately in PR #16. |

## Remaining design details

L1, L3 and L4 are resolved in the correction decision record. H1-H8 are retained where they do not block the approved FD decisions. Instructor sign-off is separate.
