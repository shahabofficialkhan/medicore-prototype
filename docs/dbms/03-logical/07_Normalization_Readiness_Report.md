# 07 Normalization readiness gate

Normalization remains on hold until the corrected functional-dependency analysis receives independent approval. This file records only the current gate and the topics to reassess after approval. It does not assign a normal form or propose a decomposition.

| Topic for the next permitted phase | Current basis to carry forward | Boundary |
|---|---|---|
| Repeating values | Seven collection relations retain qualifications, preferences, permissions, symptoms and other repeated facts. | Reassess only after the FD review is approved. |
| Candidate keys | 52 minimal candidate-key sets are enumerated from the corrected basis, including seven alternate keys and two temporal OCCUPANCY candidates. | Recheck any later business decision that changes keys. |
| Key-only relations | Six relations have no nontrivial FD under the submitted basis. | This alone does not establish a normal form. |
| History identity | Three history relations use dedicated event IDs, so identical actions remain distinct. | Event IDs do not prove event order. |
| Scheduling | Slot identity and duration rules are approved; doctor overlap is limited to active/bookable sessions. | Keep active-session dependencies conditional and historical rows intact. |
| Conditional uniqueness | Cancelled slot reuse, replacement references, current report marking and other filtered rules remain scoped. | Do not promote filtered rules into unconditional FDs. |
| Temporal occupancy | Positive half-open second-precision intervals, no overlaps or gaps, and transfer continuity are approved. | MOVEMENT_CODE remains the selected PK; interval exclusion needs separate enforcement. |
| Cross-relation checks | Patient/booking identity, site consistency, actor identity and accepted replacement slots follow joins or lifecycle constraints. | Do not treat joins or minimum participation as local FDs. |

**Next permitted milestone:** independent approval of the corrected FD package. Only then may the team begin normalization.
