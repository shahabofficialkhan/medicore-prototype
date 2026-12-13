# SWCare database design

**Corrected FD package** • Awaiting a second independent review

The academic project covers outpatient scheduling, clinical records, basic fees and receipts, and the approved inpatient extension. The root application is a prototype. These documents define the semester database design separately.

| Phase | Status | Primary material |
|---|---|---|
| 01 Requirements | Baseline with later decisions | [Reading copy](01-requirements/Requirements.md) · [Original Word file](01-requirements/SWCare_Requirements_Specification_V2.docx) |
| 02 Conceptual model | [Approved](02-conceptual/00_Approval.md) | [Design report](02-conceptual/07_Conceptual_Design_Report.md) · [ERD](02-conceptual/SWCare_Conceptual_ERD.png) · [EERD](02-conceptual/SWCare_Enhanced_EERD.png) |
| 03 Logical design | Baseline approved; corrections recorded | [Corrected schema](03-logical/SWCare_Relational_Schema.md) · [Relations](03-logical/02_Relation_Register.md) · [Keys](03-logical/03_Primary_Key_Register.md) · [Foreign keys](03-logical/04_Foreign_Key_Register.md) · [Integrity rules](03-logical/05_Integrity_Constraints_Register.md) |
| 04 Functional dependencies | Corrected; awaiting independent review | [PDF report](04-dependencies/SWCare_Functional_Dependencies.pdf) · [Word report](04-dependencies/SWCare_Functional_Dependencies.docx) · [Expanded basis](04-dependencies/05_Expanded_FDs.csv) · [Decision log](04-dependencies/00_Correction_Decisions.md) · [Register](04-dependencies/01_Functional_Dependency_Register.md) · [Closures](04-dependencies/02_Key_Closures.csv) · [Minimal cover](04-dependencies/03_Minimal_Cover.csv) · [Validation](04-dependencies/04_Exceptions_and_Validation.md) |
| 05 Normalization | On hold | Await the review verdict and resolve any blockers. |

## Review instructions

Start with the [independent review prompt](REVIEW_PROMPT.md), then read the [correction decision log](04-dependencies/00_Correction_Decisions.md). Review the updated schema, key register, integrity constraints, FD register and exception report together. The corrected cover is tested against the revised stated basis; independently assess whether that basis captures all applicable business rules.

The project owner approved the corrections. Independent approval is still pending. Normalization and physical implementation remain on hold.

The original conceptual and logical drawings remain the approved 12 December baseline and are not the controlling representation of the corrected key/FK details. The corrected schema text and registers control this resubmission. The phase directories retain editable source files and the original baseline diagrams. [Checksums](SHA256SUMS) cover the published documents except the checksum file itself.
