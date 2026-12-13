# SWCare database design

**External review recorded 13 December 2026.** The independent verdict supplied by the owner approved revision `c9b7d6ed56c95abce63ec29addb83429f14f9b15` for normalization. This records the external verdict only. No GitHub approval is claimed. The owner supplied the final independent verdict for PR #16 (`f578ac7`). Normalization is approved through BCNF under the 53-key basis. No decomposition is required. SQL DDL and physical implementation require team authorization and any required formal GitHub approval.

The academic project covers outpatient scheduling, clinical records, basic fees and receipts, and the approved inpatient extension. The root application is a prototype. These documents define the semester database design separately.

| Phase | Status | Primary material |
|---|---|---|
| 01 Requirements | Baseline with later decisions | [Reading copy](01-requirements/Requirements.md) · [Original Word file](01-requirements/SWCare_Requirements_Specification_V2.docx) |
| 02 Conceptual model | [Approved](02-conceptual/00_Approval.md) | [Design report](02-conceptual/07_Conceptual_Design_Report.md) · [ERD](02-conceptual/SWCare_Conceptual_ERD.png) · [EERD](02-conceptual/SWCare_Enhanced_EERD.png) |
| 03 Logical design | Baseline approved; corrections recorded | [Corrected schema](03-logical/SWCare_Relational_Schema.md) · [Relations](03-logical/02_Relation_Register.md) · [Keys](03-logical/03_Primary_Key_Register.md) · [Foreign keys](03-logical/04_Foreign_Key_Register.md) · [Integrity rules](03-logical/05_Integrity_Constraints_Register.md) |
| 04 Functional dependencies | External FD approval recorded | [PDF report](04-dependencies/SWCare_Functional_Dependencies.pdf) · [Word report](04-dependencies/SWCare_Functional_Dependencies.docx) · [Expanded basis](04-dependencies/05_Expanded_FDs.csv) · [Decision log](04-dependencies/00_Correction_Decisions.md) · [Register](04-dependencies/01_Functional_Dependency_Register.md) · [Closures](04-dependencies/02_Key_Closures.csv) · [Minimal cover](04-dependencies/03_Minimal_Cover.csv) · [Validation](04-dependencies/04_Exceptions_and_Validation.md) |
| 05 Normalization | Approved externally | [Normalization report](https://github.com/shahabofficialkhan/medicore-prototype/blob/docs/swcare-normalization/docs/dbms/05-normalization/README.md) |

## Review instructions

See [review instructions](REVIEW_PROMPT.md). The Word and PDF reports are historical snapshots of the 52-key submission. Current status and amendments are in the Markdown registers and CSVs.

The original conceptual and logical drawings remain the approved 12 December baseline and are not the controlling representation of the corrected key/FK details. The corrected schema text and registers control this resubmission. The phase directories retain editable source files and the original baseline diagrams. [Checksums](SHA256SUMS) cover the published documents except the checksum file itself.
