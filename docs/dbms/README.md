# SWCare database design

**Review requested** • Functional dependencies before normalization

The academic project covers outpatient scheduling, clinical records, basic fees and receipts, and the approved inpatient extension. The root application is a prototype. These documents define the semester database design separately.

| Phase | Status | Primary material |
|---|---|---|
| 01 Requirements | Baseline with later decisions | [Reading copy](01-requirements/Requirements.md) · [Original Word file](01-requirements/SWCare_Requirements_Specification_V2.docx) |
| 02 Conceptual model | [Approved](02-conceptual/00_Approval.md) | [Design report](02-conceptual/07_Conceptual_Design_Report.md) · [ERD](02-conceptual/SWCare_Conceptual_ERD.png) · [EERD](02-conceptual/SWCare_Enhanced_EERD.png) |
| 03 Logical design | [Approved](03-logical/00_Approval.md) | [Schema](03-logical/SWCare_Relational_Schema.md) · [Diagram](03-logical/SWCare_Relational_Schema.png) · [Integrity rules](03-logical/05_Integrity_Constraints_Register.md) |
| 04 Functional dependencies | Awaiting independent review | [Report](04-dependencies/SWCare_Functional_Dependencies.pdf) · [Register](04-dependencies/01_Functional_Dependency_Register.md) · [Closures](04-dependencies/02_Key_Closures.csv) · [Minimal cover](04-dependencies/03_Minimal_Cover.csv) |
| 05 Normalization | On hold | Await the review verdict and resolve any blockers. |

## Review instructions

Start with the [independent review prompt](REVIEW_PROMPT.md). Use the approval notes to resolve earlier proposal labels. Review the logical [open details](03-logical/09_Logical_Design_Validation_Report.md) and [dependency exceptions](04-dependencies/04_Exceptions_and_Validation.md) together. The proposed cover is tested against its stated basis. Whether that basis captures every applicable business rule is a separate question.

The three full-tuple history keys and the two timing-based occupancy candidates deserve particular scrutiny. Return the verdict and evidence to the project owner. A technical review does not modify an approval record.

The four directories contain the source files for each phase, including editable diagrams. [Checksums](SHA256SUMS) cover the published documents except the checksum file itself.
