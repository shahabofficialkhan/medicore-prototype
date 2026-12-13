# SWCare Phase 1 — Independent MySQL mapping review

13 December 2026 · [Draft PR #17](https://github.com/shahabofficialkhan/medicore-prototype/pull/17) · [Reviewed mapping `00d0bab`](https://github.com/shahabofficialkhan/medicore-prototype/commit/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab) · [Approved baseline `b4df3aa`](https://github.com/shahabofficialkhan/medicore-prototype/commit/b4df3aaf4be81941b257171b3f10ab5ac4d45672)

**Verdict — Conditionally Approved.** The mapping preserves all 43 relations, 249 attributes, 53 candidate keys and 71 foreign-key groups. Physical limits, comparison rules and lifecycle decisions still require approval. Keep PR #17 in draft. DDL generation, database execution and merge require separate authorization.

**Next engineering target** — Resolve the [Phase 1 decisions](#5-engineering-handoff) and record approved choices in the mapping documentation. Recheck the mapping against the unchanged baseline before requesting authorization for Phase 2.

## 1. Local environment and access

| Check | Observed during the review |
|---|---|
| Mac and terminal | macOS 27.2.1, arm64, Darwin 27.2.0. Local zsh commands succeeded. |
| Git and GitHub | Apple Git 2.50.1 and GitHub CLI 2.103.0. Git identity was configured. Authenticated reads of the HTTPS repository and PR succeeded. |
| Source isolation | The existing checkout was on `main` at `5cad825`, 12 commits behind `origin/main`, with five staged files. Review work used a separate local clone of `feature/swcare-mysql-mapping`. Its reviewed commit was a direct child of the PR base on `docs/swcare-normalization`. |
| MySQL Server | The running Homebrew executable and initial server greeting both identified **26.7.0**. |
| Endpoints | Classic protocol on `127.0.0.1:3306` and `/tmp/mysql.sock`. X Protocol on `127.0.0.1:33060` and `/tmp/mysqlx.sock`. The local configuration binds both to IPv4 loopback. |
| Client and Workbench | MySQL client 26.7.0 ran successfully. The Workbench 26.7.0 application bundle and executable were present. Workbench login and GUI operation were untested. |

The connection closed after the initial server greeting, before authentication. No database was selected and no SQL was sent. The application account, privileges, effective SQL mode, time zone, collation, InnoDB page size and row format remain unverified.

## 2. Independent review result

The proposed MySQL 8.4 compatibility target and the observed 26.7.0 development server are distinct. No type change follows from the version difference alone. Record both and decide which versions need later testing.

The reviewed change at `00d0bab` adds the [mapping rationale][readme], [relation sheets][sheets], [CSV][csv] and a status entry in `docs/CURRENT_STATE.md`. No path under `docs/dbms` changed. The review compared the two mapping representations with the parent revision’s [textual schema][schema], [key register][keyreg], [FK register][fkreg], [closures][closures], [minimal cover][cover] and [integrity rules][rules].

| Independent check | Result |
|---|---|
| Signatures and presence | 43 relations and 249 ordered attributes. All names, relation IDs and nullability markers match. 203 required, 46 nullable. |
| CSV and sheets | All 249 positions agree on type, domain, nullability and FK destination. Key membership and component order agree. The CSV supplies column collations. |
| Candidate keys | 43 primary, eight declared alternate and two temporal OCCUPANCY keys. All components required. Enumeration from the 209 dependencies recovered exactly 53 minimal keys. All 53 closures and 69 component-removal results match the register. |
| References | 71 references to complete parent primary keys over 72 source columns, including 12 optional references. All source/target pairs match in type, length, character set and collation. F65 pairs WARD_CODE and BED_NUMBER in that order. |
| Character data | All 196 character columns specify `utf8mb4_0900_bin`. The 53 remaining positions have no character collation, including the binary credential field. |

To reproduce the key checks, group the [209 dependencies][cover] by relation. For each subset of its attributes, add the dependent of each rule whose determinant is present until the set stops growing. Keep only minimal subsets whose closure contains the whole relation. Compare the resulting sets with the [closure register][closures] and recompute the closure after dropping each component. For each foreign key, match the ordered source fields to the entire referenced primary key, including both fields of F65.

These checks cover the static mapping. Runtime enforcement, driver behavior and physical schema creation remain untested.

## 3. Proposed corrections for approval

### A. Document physical names and full-key requirements

The longest table and column names are `HOSPITAL_SETTING_HISTORY` (24) and `RESPONSIBLE_DOCTOR_CODE` (23). Both fit the [64-character object-name limit](https://dev.mysql.com/doc/refman/26.7/en/identifier-length.html). **GRANT and CHANGE are reserved** in [8.4](https://dev.mysql.com/doc/refman/8.4/en/keywords.html) and [26.7](https://dev.mysql.com/doc/refman/26.7/en/keywords.html). Document consistent identifier quoting for future SQL, preserving the approved names. Check generated constraint and index names separately.

A character can require [four bytes in utf8mb4](https://dev.mysql.com/doc/refman/26.7/en/charset-unicode-utf8mb4.html). Four full candidate keys require more than 768 bytes at maximum length.

| Full key | Maximum character payload |
|---|---:|
| ACCOUNT.LOGIN | 1,280 bytes |
| DOCTOR_QUALIFICATION (PERSON_CODE, QUALIFICATION) | 1,276 bytes |
| HOSPITAL_PREFERENCE (HOSPITAL_CODE, PREFERENCE) | 1,276 bytes |
| CONSULTATION_SYMPTOM (VISIT_CODE, SYMPTOM) | 1,276 bytes |

These fit InnoDB DYNAMIC with 16 KiB pages (3,072 bytes) or 8 KiB pages (1,536 bytes). They exceed the 4 KiB page limit (768 bytes) and COMPACT or REDUNDANT limit (767 bytes). Document a compatible configuration and verify it later. Prefix uniqueness would change the candidate keys. See [8.4 limits](https://dev.mysql.com/doc/refman/8.4/en/innodb-limits.html) and [26.7 limits](https://dev.mysql.com/doc/refman/26.7/en/innodb-limits.html).

### B. Approve limits and comparison behavior by domain

- The 107 `VARCHAR(64)` identifiers preserve zeroes, hyphens and prefixes. This is a proposed value limit, independent of MySQL's object-name limit. Validate representative maximum reference, staff number and bed number lengths. Keep each change synchronized across every [referencing column](https://dev.mysql.com/doc/refman/26.7/en/create-table-foreign-keys.html).
- Under the proposed [NO PAD binary collation](https://dev.mysql.com/doc/refman/26.7/en/charset-binary-collations.html), `A01`, `a01` and `A01 ` can be different keys. Visually identical Unicode sequences can also differ. Decide equality separately for login, codes, keyed labels and currency grouping. Do not silently trim or fold values. Reject overlength inputs before binding, including [excess trailing spaces](https://dev.mysql.com/doc/refman/26.7/en/char.html).
- Login and six email columns allow 320 characters, five phones 40, four streets 512, labels 255 and categories 100. These are storage budgets. Verify the longest supported values, particularly qualification, symptom, experience, response and prescription directions. `VARBINARY(512)` permits a 512-byte credential verifier. Confirm the encoded format fits.
- **T33 history capacity** needs a definition. [T31](https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv#L183-L186) has four independent narrative fields. Each [TEXT](https://dev.mysql.com/doc/refman/26.7/en/string-type-syntax.html) permits 65,535 bytes. [PRIOR_VERSION](https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv#L197) has room for one such field. A complete snapshot could require 262,140 bytes before serialization overhead. If it means a whole snapshot, size the encoded value and consider MEDIUMTEXT. If it is one prior field, verify its encoded size fits. Preserve the approved single-value interpretation and amendment history.

### C. Protect exact time and numeric values before conversion

- **C17–C18**. The 38 `DATETIME(6)` columns include session and slot bounds. Keep the proposed common UTC representation and whole microseconds in `BIGINT UNSIGNED` subject to approval of the input resolution. Unsigned permits zero. Require a positive duration, valid endpoints inside the session, exact elapsed equality and inverse recovery on every slot, including history. Preserve both session/start and session/end keys. A duration update must preserve this equality for every stored slot. Never pass through a millisecond-only representation.
- **C34–C35**. The four `DATETIME(0)` endpoints align admission, occupancy and discharge. Reject fractional seconds before conversion. Keep positive half-open intervals, exact transfer boundaries and no overlaps per stay or bed. Keys alone cannot enforce continuity. Birth remains a calendar `DATE`.
- MySQL can [round fractional seconds without warning](https://dev.mysql.com/doc/refman/26.7/en/fractional-seconds.html). Validate original precision, ambiguity and UTC range before binding. In offline arithmetic, adding 900,000,000 microseconds to 23:55:00.125001 gave 00:10:00.125001 on the next day. A one-microsecond step from 23:59:59.999999 UTC reached midnight. Both reversed exactly. These checks used no MySQL session.
- **C31–C32 and H6**. Quoted fees and receipts use signed `DECIMAL(19,4)`, up to 15 integral and four fractional digits, with `VARCHAR(16)` currency. A supplied quote requires currency. Receipt amount and currency are mandatory. Preserve the approved nullable quote fields and separate service-date and receipt-date accounting. Approve scale, permitted currencies and treatment of excess precision before accepting amounts. [MySQL may round excess fractional digits even in strict mode](https://dev.mysql.com/doc/refman/26.7/en/precision-math-expressions.html). Avoid implicit rounding, floating-point conversion and guessed sign restrictions.
- Four [BOOLEAN flags](https://dev.mysql.com/doc/refman/26.7/en/numeric-type-syntax.html) require two-value enforcement later. The two unsigned integer ordinals allow 0 through 4,294,967,295. Preserve prescription-local line identity and order-local report version identity. No rule establishes the first number or gap handling.

### D. Carry conditional and lifecycle rules forward

1. **Reference discrepancy**. [C02][rules] names F01–F66. The [FK register][fkreg] also contains F67–F71, and the mapping correctly includes all five actor references. Use all 71 groups in later validation and retain the approved baseline unchanged.
2. **Conditional uniqueness**. The CSV key column covers unconditional keys. Add separate references to C04, C19, C22, C30/C40 and C41 so later implementation preserves unique supplied replacements, live slot claims, successful successors, current released reports and accepted offers within their respective scopes. Do not add unconditional uniqueness on slot, original booking, order or request references. Retain the C15 practice/placement exclusive choice.
3. **Draft state**. C06 distinguishes published sessions and issued prescriptions from drafts. T25 has no explicit publication marker and T36 requires `ISSUED_AT` even though a draft may have no lines. Clarify where draft state lives and how publication is determined. Keep the approved nullability and avoid fabricated timestamps.

## 4. H1–H8 preservation

No mapped type settles the open [policy questions][rules]. The following checks distinguish what the mapping supports from decisions still required.

| Policy | Preserved scope and open decision |
|---|---|
| H1 | Purpose-specific accounts and unique login remain. Login comparison and context switching need decisions. |
| H2 | Person, patient, delegate, verification, grant interval and three permissions remain distinct. Guest matching, proof, expiry and revocation procedures remain open. No inference from names or phones. |
| H3 | Hospital placement retains its required Unit and the Unit retains branch and department. No general OPD exception was added. |
| H4 | One final response per request and an optional accepted-offer time remain. Active schedule status, emergency exceptions, no-show deadline and online evidence remain open. |
| H5 | Order-local report versions, current flag, release time and amendment author remain. Current-release conditions still need enforcement. Uploads, unsolicited results, correction and release authority remain open. |
| H6 | Quotes and receipts remain distinct. Scale, currency vocabulary, fee timing, prepayment, refunds and overpayment remain open. No balance or currency default was inferred. |
| H7 | C18 exact arithmetic and C34 half-open occupancy remain settled. UTC storage does not determine reporting days, month boundaries or other interval policies. |
| H8 | Dedicated event identities and prior content remain. Review ownership, retention, backup and restore targets remain open. No general audit relation was added. |

## 5. Engineering handoff

The next milestone is a reviewed Phase 1 mapping with the following decisions recorded. Suggested owners are listed by role.

| Suggested owner | Decision or deliverable | Acceptance evidence |
|---|---|---|
| Database engineer | Choose supported MySQL versions, an InnoDB configuration and a quoting convention. | Show that all four wide keys fit at full length and that `GRANT` and `CHANGE` retain their names. Distinguish documented defaults from observed settings. |
| Product and application engineering | Approve field lengths, verifier capacity and equality for identifiers, login, keyed labels and currency. | Provide maximum-length and comparison examples, including leading zeroes, case, Unicode and trailing spaces. |
| Clinical workflow owner | Define the content of `PRIOR_VERSION` and explain how draft sessions and prescriptions are represented under C06. | Show that the largest permitted prior value fits and that a draft does not require a fictitious event time. Escalate any logical change separately. |
| Scheduling and finance owners | Confirm input precision and time conversion under C18, plus money scale and currency handling under H6. | Include exact midnight and transfer examples, and specify how to handle input that would lose precision. Keep unrelated H7 reporting decisions open. |
| Database reviewer | Check conditional rules and all 71 FK groups after any approved mapping revision. | Reconcile the CSV and relation sheets, rerun the key and reference checks, and document outstanding policy choices. |

The review leaves the approved BCNF model intact. No final DDL was generated or executed.

[readme]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/README.md
[sheets]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/relations.md
[csv]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv
[schema]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/SWCare_Relational_Schema.md
[keyreg]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/03_Primary_Key_Register.md
[fkreg]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/04_Foreign_Key_Register.md#L74-L78
[closures]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/02_Key_Closures.csv
[cover]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/03_Minimal_Cover.csv
[rules]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/05_Integrity_Constraints_Register.md
