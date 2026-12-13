# SWCare independent database review, corrected FD resubmission

Act as an independent relational database reviewer and university DBMS examiner. Review the corrected SWCare functional dependency package and decide whether the team may begin normalization. Be critical. Do not grant automatic approval. Write in clear English. The project owner approved the business decisions summarized in `04-dependencies/00_Correction_Decisions.md`; independent approval remains pending.

## Review target and authority

Review the current head of branch `docs/swcare-fd-corrections` in `shahabofficialkhan/medicore-prototype`, under `docs/dbms/`. The correction is based on reviewed revision `3e9aef43a28b04888abecf582e1956cc2a410bae`. If a commit URL is supplied, use that exact revision and state it. The repository is public. Treat the reviewed documents as the academic database design; do not substitute application code, a prototype database or the team plan.

Read these materials together:

1. `04-dependencies/00_Correction_Decisions.md`
2. `03-logical/SWCare_Relational_Schema.md`
3. `03-logical/02_Relation_Register.md`, `03_Primary_Key_Register.md`, `04_Foreign_Key_Register.md` and `05_Integrity_Constraints_Register.md`
4. `02-conceptual/03_Entity_and_Attribute_Register.md`, `04_Relationship_Register.md` and `05_Cardinality_and_Participation_Matrix.md`
5. `04-dependencies/01_Functional_Dependency_Register.md`, `02_Key_Closures.csv`, `03_Minimal_Cover.csv`, `05_Expanded_FDs.csv` and `04_Exceptions_and_Validation.md`
6. `04-dependencies/SWCare_Functional_Dependencies.docx` and `.pdf`

The older logical design approval report and diagrams document the 12 December baseline. The corrected textual schema and registers control the correction details. Disclose any inaccessible material, but do not treat a duplicate-format limitation as a missing rule if its text equivalent is available.

## Review tasks

- Reconcile 34 conceptual types, 54 business relationships, three inheritance links, 43 relations, 249 attribute positions, 43 primary keys, 71 foreign-key groups and seven alternate keys. Confirm all five new actor references target PERSON_CODE and every FK points to a complete existing primary key.
- Independently enumerate all minimal candidate keys from the revised relation inventory and unconditional FD basis. The submitted hypothesis is 52 sets: 43 primary keys, seven alternate keys and two temporal OCCUPANCY keys. Do not expect the previous totals of 48 keys, ten key-only relations, 207 expanded statements or 186 cover statements to persist. Compare against the corrected claimed totals: six key-only relations, 238 expanded dependencies and 208 minimal-cover dependencies. Explain any mismatch.
- Recompute each key closure and remove each key component in turn. Verify the expanded basis and minimal cover imply one another. Check each cover dependency for redundant removal and each determinant component for extraneousness. Report the computation performed and one worked closure and redundancy check. Assess mathematical correctness separately from business completeness.
- Review T15 HOSPITAL_SETTING_HISTORY, T23 AFFILIATION_REVIEW and T33 CONSULTATION_AMENDMENT. Confirm dedicated event IDs preserve identical occurrences and that AFFILIATION_REVIEW.REASON is optional. Check that the IDs do not falsely imply chronological order.
- Review B-02: SESSION doctor overlap is restricted only for active/bookable sessions; historical overlaps remain. Check that `(SESSION_CODE, STARTS_AT)` identifies SLOT_CODE for all stored slots and that each slot exactly matches the declared session duration. Keep `(DOCTOR_CODE, STARTS_AT) → SESSION_CODE` conditional on active/bookable sessions. Do not promote a conditional rule into an unconditional key.
- Verify the approved UNIT key `(DEPARTMENT_CODE, BRANCH_CODE)` and REGISTRATION key `(HOSPITAL_CODE, LOCAL_REFERENCE)` and the related FDs/closures.
- Verify CHANGE stores one final response per request. Check that a successful replacement uses the offered slot recorded as accepted in CHANGE_SLOT and obeys the same-patient, outcome and replacement-reference rules. Preserve conditional treatment of nullable replacement references, rejected/cancelled attempts and slot reuse.
- Verify REPORT has order-local VERSION_NUMBER, alternate key `(ORDER_CODE, VERSION_NUMBER)`, and IS_CURRENT_RELEASED. Check the at-most-one current released version rule without asserting the unsupported global FD `ORDER_CODE → REPORT_CODE`.
- Review OCCUPANCY under C33–C36: positive half-open `[ENTERED_AT, EXITED_AT)` intervals, second precision, no overlap or transfer gaps, one current bed for an open stay, at most one active stay per bed, admission/discharge alignment and branch consistency. Recheck `(STAY_REFERENCE, ENTERED_AT)` and `(WARD_CODE, BED_NUMBER, ENTERED_AT)`. Preserve MOVEMENT_CODE as selected PK. Explain why the keys alone do not enforce every temporal constraint.
- Check R17/R38 minimum participation against lifecycle: drafts may have no slots or prescription lines; publication/issue requires at least one. Check C21/C23 replacement acceptance. Keep these as lifecycle/cross-relation rules, not local FDs.
- Check actor FKs for EDITOR, REVIEWER, AUTHOR, RECORDED_BY and DECIDED_BY. Confirm DECIDED_BY remains optional and the existing staff reviewer link remains intact.
- Check FR-21 vital measurement handling: the approved correction keeps the existing optional OBSERVATIONS field and adds no relation. Review the treatment of historical affiliations, cancelled-slot reuse, replacement references, joined paths and nullable values. Do not convert them to unconditional FDs.

## Required response

1. Put exactly one verdict at the top: `APPROVED FOR NORMALIZATION`, `CHANGES REQUIRED` or `INSUFFICIENT EVIDENCE`. Approval is appropriate only if all material mathematical and structural checks pass and the stated basis is business-complete enough for normalization.
2. State the exact reviewed revision and list material actually examined.
3. Provide a compact expected-versus-observed count table and state the dependency basis and nullable-value assumptions.
4. List findings by severity with finding ID, file, relation/rule, evidence or counterexample, minimum correction, retest and whether it blocks normalization. Separate substantive defects from preferences.
5. Give a compact disposition for every relation, grouped by module. State whether the cover is equivalent and irreducible, and separately whether it is complete relative to the verified business rules.
6. End with a short handoff suitable to paste into the work chat. Include revision, verdict, blocking IDs, required edits, decisions only the project owner can make, and the next permitted step.

Do not perform 1NF, 2NF, 3NF, BCNF, SQL DDL or physical implementation. The next milestone is independent approval of the corrected FD analysis.
