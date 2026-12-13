# SWCare Phase 1.1 — Physical mapping decisions and revalidation

13 December 2026 · [Draft PR #17][pr] · [Mapping 00d0bab][mapping-commit] · [Phase 1 review at 39dea63][review] · [Frozen BCNF baseline b4df3aa][baseline] · [Owner decision register](SWCare-Phase-1.1-Owner-Decision-Register.md)

**Verdict — Conditionally Approved for Phase 1.1. Phase 2 DDL is on hold.** All 43 relations, 249 positions, 53 candidate keys, 71 foreign key groups and 209 minimal-cover dependencies reconcile. The project owner has approved D1 (MySQL target), D2 (identifier policy), and the case-sensitive login equality component of D3; the status and remaining conditions are recorded in the [owner decision register](SWCare-Phase-1.1-Owner-Decision-Register.md). Other owner decisions and engineering verification remain outstanding. No production data was inspected.

**New since Phase 1.** The audit found a version-dependent foreign key enforcement risk, reconciled six omitted worksheet entries, and identified 18 foreign keys that could reuse candidate-key indexes. Offline tests reproduced precision loss in a JavaScript client and measured a full example amendment snapshot at 262,199 bytes. The outstanding issues concern the physical design and its documentation.

**Next milestone — Close the remaining physical decisions and technical checks.** D1 and D2 are approved. D3 case-sensitive login equality is approved. D4 whitespace handling, D5 Unicode normalization and accepted formats, and D6 credential-verifier format/capacity remain open. Resolve H6/H7, clinical-history capacity, draft lifecycle, conditional enforcement and MySQL 9.7 compatibility. Phase 2 DDL remains on hold pending explicit authorization.

[Retest results](#retest-results) · [Decision matrix](#decision-matrix) · [Owner decision register](SWCare-Phase-1.1-Owner-Decision-Register.md) · [Findings](#findings-by-severity) · [Constraint coverage](#constraint-coverage) · [H1–H8](#policy-boundaries) · [Engineering handoff](#engineering-handoff) · [Sources](#evidence-and-version-scope)

## Retest results

The review used an isolated clone at [39dea63][review-commit]. The parent chain is `39dea63 → 00d0bab → b4df3aa`. The mapping tree matches `00d0bab` and the entire `docs/dbms` tree matches `b4df3aa`. All 42 entries in the [checksum manifest][manifest] matched. The [project source guide][guide] gives precedence to the corrected text registers and CSVs over the historical diagrams and 52-key exports.

| Check | Expected | Independent result |
|---|---|---|
| Relations and attributes | 43 and 249 | **Pass**. Same ordered signatures in [schema][schema], [relation register][rr], [sheets][sheets] and [mapping CSV][csv]. No missing, duplicate, extra or misnamed positions. |
| Nullability | 203 required, 46 nullable | **Pass**. Zero mismatches. No nullable candidate-key part. |
| Candidate keys | 43 primary + 8 declared alternate + 2 derived temporal | **Pass**. All 53 sets and 69 component positions match, including key order, both SLOT alternatives and both OCCUPANCY determinants. |
| Foreign keys | 71 groups, 72 components | **Pass**. 59 required and 12 optional groups. All target complete primary keys. Zero target, ordering, type, length, character set or collation mismatches. |
| Domains | 249 mapped fields | **Pass**. All 17 domain labels resolve consistently to proposed types. 196 character positions specify `utf8mb4_0900_bin`. The other 53 positions omit character collation, including the binary verifier. No inconsistent declaration for a repeated column name. |
| Dependencies | 240 expanded, 209 minimal | **Pass**. Regenerated all 240 single-attribute dependencies from the keys. The [expanded basis][expanded] and [cover][cover] gave identical closures on **16,972 subsets**. The [grouped register][fdreg] expands to the same 209 arrows. |
| Minimality and BCNF | 53 keys, 69 key-part removals | **Pass**. All recorded [closures][closures] and drop-one results reproduced. Removing each of 209 rules and testing 239 determinant-component removals found zero redundant rules and zero extraneous components. All determinants are superkeys under the approved basis. Six relations have no nontrivial local FD. |
| Traceability | 34 entity types, 54 links, 51 requirement rows | **Pass with documentation exceptions**. 21 strong, 8 associative, 3 subtype and 2 weak types plus 7 collections and 2 bridges. Checked both ends of all 54 links, the requirement IDs, C01–C41 and H1–H8. See Medium 3 through 5. |

**Reproduction method.** Parse by relation ID and column name, keeping component numbers and repeated FK IDs. Read the BOM-bearing registers with a CSV parser, preserving quoted commas and handling mixed line endings. For each relation, enumerate all subsets including the empty set. Repeatedly add dependents whose determinants are present until the closure stops changing. Keep the inclusion-minimal full closures. Compare those sets with the registered keys, then compare key order separately with each register and sheet. For redundancy, remove one dependency and retest implication. For an extraneous attribute, remove one determinant part and retest the dependent under the full cover.

**Sensitivity check.** The validator rejected all 11 in-memory changes tested independently — a missing row, duplicate, nullability flip, missing PK marker, wrong key position, changed collation, shorter identifier, changed signedness, wrong FK target, broken F65 component and missing temporal membership. Source files were unchanged.

## Decision matrix

**A** = technically verified. **B** = safe engineering recommendation. **C** = explicit owner or business approval required (rows now approved are marked Owner-approved). **D** = insufficient evidence. A verified technical result or owner approval does not authorize implementation. The numbered findings below give the evidence. V1–V9 link to the version references below.

| Decision | Current proposal | Recommended resolution | Evidence | Approval required |
|---|---|---|---|---|
| **Owner-approved · Compatibility target (D1)** | MySQL 9.7 LTS primary; 8.4 LTS fallback; local server 26.7.0 retained for development. | Use InnoDB and explicit table-level foreign keys. Verify external course/hosting requirements and the selected 9.7 patch before deployment. | [Three-version comparison](#mysql-target-decision), High 1, [decision register](SWCare-Phase-1.1-Owner-Decision-Register.md) | Owner approval recorded 13 Dec 2026; engineering verification remains |
| **A · Index capacity** | InnoDB, no row format or page size pinned | Full declared keys fit DYNAMIC with 16 or 8 KiB pages. Prefer 16 KiB for row headroom. Never shorten unique keys to prefixes. | Medium 1, V2–V3 | Engineering to select a compatible configuration |
| **D · Effective environment** | Service observed on the Mac | Obtain authorized evidence of actual page size, row format, SQL modes, identifier case behavior, connection encoding and time zone before claiming runtime compatibility. | Local checks below | Separate permission for online verification |
| **Owner-approved · Identifier policy (D2)** | All 107 Identifier attributes use VARCHAR(64) and utf8mb4_0900_bin. | Preserve case, prefixes, hyphens and leading zeros; do not auto-convert case or trim. Retain existing key scopes and matching FK definitions. Applies only to Identifier, not LOGIN or descriptive text. | [CSV][csv], Medium 2, V4, [decision register](SWCare-Phase-1.1-Owner-Decision-Register.md) | Owner approval recorded 13 Dec 2026; no logical mapping change required |
| **Owner-approved · Login case-sensitivity (D3)** | LOGIN VARCHAR(320), candidate key, mapped provisionally with utf8mb4_0900_bin; CREDENTIAL_PROOF VARBINARY(512). | Case-sensitive login equality approved: case-only variants are distinct; do not lowercase or case-fold. The selected collation also has NO PAD and UTF-8-byte comparison semantics, so whitespace and Unicode normalization need separate policy decisions. Verifier algorithm and 512-byte capacity remain unverified. | High 2, Medium 2, V4, [decision register](SWCare-Phase-1.1-Owner-Decision-Register.md) | Case sensitivity approved 13 Dec 2026; D4–D6 and technical checks remain open |
| **C · H6 money** | Signed `DECIMAL(19,4)`, currency up to 16 characters | Approve scale, valid currency values and handling of nonrepresentable inputs. Preserve separate service and receipt totals. | High 3, C31–C32, V5 | Finance or project owner |
| **B · C18 transport** | UTC `DATETIME(6)`, integer microseconds | Require lossless conversion and exact elapsed checks in both directions for all stored slots. Reject lossy input before binding. | High 4, V6 | Engineering to specify the adapter and tests |
| **C · H7 conventions** | Microsecond grid proposed. Reporting zone unspecified. | Confirm accepted resolutions, source-zone handling, service-date basis, reporting zone and day/month cutoffs. Keep C34 occupancy at whole seconds. | High 4, [H7][policies] | Owner. C18 exactness and C34 are settled. |
| **C · Amendment history** | One `TEXT` prior value | Define field versus snapshot and the encoding. For a complete snapshot consider `MEDIUMTEXT` after bounding the serialized value. | High 5, V7 | Clinical workflow owner |
| **C · Draft lifecycle** | T25 has no explicit publication field. T36 requires issue time. | Identify authoritative publication, bookability and issuance signals. Decide whether drafts persist in these relations. | High 6, Medium 4, C06 | Workflow owner. Any logical change needs separate review. |
| **B · Conditional constraints** | CSV lists unconditional keys only | Carry forward every conditional and cross-row obligation in a separate enforcement plan. Use the [coverage table](#constraint-coverage). | High 7, C04/C19/C22/C40/C41, V8–V9 | Engineering design review. Owner defines open state predicates. |
| **A · F01–F71 reconciliation** | C02 names only F01–F66 | Retain all 71 groups and the complete F65 pair. Use the corrected register and L4 as the implementation checklist. | Medium 3, [FK register][fk], [decisions][decisions] | No logical change. Permission needed for any source erratum. |

## MySQL target decision

**13 December 2026 · Owner-approved target.** The project owner approved MySQL 9.7 LTS as the primary compatibility target, MySQL 8.4 LTS as the compatibility fallback, and retention of the existing local MySQL 26.7.0 Innovation server as the development environment. The [mapping README][readme] now records this decision. Repository Markdown did not establish an external course or hosting requirement; check those before grading or deployment.

| Server and foreign key manual | Release track | Inline column references | Approved project role |
|---|---|---|---|
| [8.4](https://dev.mysql.com/doc/refman/8.4/en/ansi-diff-foreign-keys.html) | LTS | Parsed and ignored | Compatibility fallback; use if required by grading or hosting. |
| [9.7](https://dev.mysql.com/doc/refman/9.7/en/ansi-diff-foreign-keys.html) | Current LTS | Enforced, implicit parent primary key allowed | **Owner-approved primary compatibility target**, subject to patch-level physical validation. |
| [26.7.0](https://dev.mysql.com/doc/refman/26.7/en/ansi-diff-foreign-keys.html) | Innovation | Enforced, implicit parent primary key allowed | Existing local development environment only; not the primary compatibility target. |

Oracle identifies [8.4 and 9.7 as successive LTS lines](https://dev.mysql.com/doc/refman/9.7/en/mysql-releases.html) and [26.7 as the first Innovation release after 9.7](https://blogs.oracle.com/mysql/mysql-july-2026-ga-releases-now-available). The [current download page](https://dev.mysql.com/downloads/mysql/) lists 9.7 LTS and 26.10 Innovation. An LTS target provides a stable grading and maintenance reference while the Innovation line advances.

Use explicit table-level foreign keys with ordered parent columns on all three versions. MySQL 9.7 LTS is the approved primary target and 8.4 LTS the fallback; 26.7.0 remains the existing local development version. Before claiming 9.7 compatibility, verify the remaining storage, collation, type and constraint assumptions against its manual and test the selected patch in a separately authorized disposable environment. Include rejection of missing parents and invalid F65 pairs across the 71 reference groups. No server change or Phase 2 authorization follows from this decision.

## Owner decisions recorded

The standalone [Owner Decision Register](SWCare-Phase-1.1-Owner-Decision-Register.md) is the authoritative log of project-owner approvals and remaining decisions.

- **D1 — MySQL compatibility target:** approved. MySQL 9.7 LTS primary; 8.4 LTS fallback; retain local 26.7.0 for development; InnoDB; explicit table-level foreign keys.
- **D2 — Identifier policy:** approved. All 107 Identifier attributes remain VARCHAR(64) with utf8mb4_0900_bin, case-sensitive exact comparison, and preservation of prefixes, hyphens and leading zeros. No trimming or automatic case conversion.
- **D3 — Login equality:** case-sensitive comparison approved; case-only variants are distinct and the application must not lowercase or case-fold. The current `utf8mb4_0900_bin` collation also makes trailing spaces significant and distinguishes different UTF-8 byte sequences. D4 whitespace handling, D5 Unicode normalization/accepted formats and D6 credential-verifier format/capacity remain open.

These approvals record design decisions only. The frozen logical baseline remains unchanged, the mapping CSV structure is unchanged, and Phase 2 DDL remains on hold.

## Findings by severity

**High** indicates a risk of invalid data, missing enforcement, information loss or a blocked workflow. **Medium** indicates a portability, capacity or traceability risk. **Low** indicates a maintainability concern. All counterexamples use synthetic data.

### High

**High 1 · Version-dependent FK enforcement.** The [8.4 manual](https://dev.mysql.com/doc/refman/8.4/en/ansi-diff-foreign-keys.html) says inline `REFERENCES` are parsed and ignored. The [26.7 manual](https://dev.mysql.com/doc/refman/26.7/en/ansi-diff-foreign-keys.html) documents enforcement and permits implicit parent primary keys. A definition tested only on the Mac could silently lose relationships on 8.4. Use separate table-level FK declarations with explicit ordered parent columns on both versions. Verify all 71 relationships from metadata and negative fixtures when authorized. This is a future implementation risk. The proposed mapping contains no DDL. See V1 and V8.

**High 2 · Comparison affects identity and policy predicates.** The project owner has now approved case-sensitive equality for `ACCOUNT.LOGIN`; values differing only by case are distinct and the application must not lowercase or case-fold them. The current mapping uses `utf8mb4_0900_bin`. MySQL 9.7 documents this as a `NO PAD` collation whose weight is the `utf8mb4` encoding bytes: trailing spaces are significant, and different encoded Unicode sequences can compare differently. Those additional semantics are not covered by the case-sensitivity approval. Do not silently trim or normalize login values; record separate owner decisions for whitespace and Unicode handling. A client that folds or trims differently can look up a different account. Variants of the same currency can split totals. A spelling variant in a status used by a conditional rule can evade that predicate. [T22 ARRANGEMENT][arrangement] is a 255-character label even though [C13][rules] depends on recognizing permanent terms. Agree a controlled representation for policy-driving values before defining predicates. No new enumeration or case rule is assumed. See V4 and the [MySQL 9.7 Unicode collation reference](https://dev.mysql.com/doc/refman/9.7/en/charset-unicode-sets.html).

**High 3 · Exact amounts can be lost before storage.** [T27][quote] and [T35][payment] allow 15 integer and 4 fractional digits, with maximum magnitude `999999999999999.9999`. In Node, conversion of that value to a binary floating-point number gave `1000000000000000`, outside the column range. MySQL may round excess scale even in strict mode. Use exact decimal transport, validate representability before binding and allow wider report totals. Missing quotes must remain distinguishable from zero. A supplied quote requires currency, while both receipt fields are mandatory. Joining one completed appointment quoted at 30 to its two receipts of 10 and 20 would incorrectly sum the quote to 60. Aggregate once per completed appointment and separately by receipt date and currency. Do not infer a default currency, refund rule, sign policy or balance. See V5.

**High 4 · Lossy timestamp conversion can collapse C18 keys.** Of the 38 `DATETIME(6)` values, the [SLOT endpoints][slots] participate in two alternate keys. Even a one-microsecond difference can matter. Node converted distinct fractions `.125001` and `.125999` of the same second to `.125`. Keep the six digits and exact integer duration through parsing, binding and retrieval. Validate the original fractional value before a parser can discard it. Reject ambiguous or nonexistent local instants and validate the range again after UTC conversion. A plain `DATETIME` retains no offset. Avoid applying an offset twice. Use integer microseconds for elapsed time. See V6.

`BIGINT UNSIGNED` includes zero and extends to `18446744073709551615` µs. The documented `DATETIME(6)` span is only `284012524799499999` µs. For each stored slot require positive duration, ordered endpoints within its session and exact end-minus-start equality. Compare the bounded difference before attempting addition. Revalidate affected history if the parent duration changes. The type limit supplies no business maximum. Keep the single birth date as a calendar date without UTC conversion. The four admission and occupancy endpoints use `DATETIME(0)`. Reject fractional bed endpoints before conversion. Both rounding and truncation could change a transfer boundary.

**High 5 · The history field can be smaller than its source.** [T31][notes] has four independent `TEXT` narratives. [T33 PRIOR_VERSION][history] can hold 65,535 bytes. Four maximum notes total 262,140 raw bytes. A compact UTF-8 JSON example took 262,199 bytes, and quoting even one maximum ASCII note took 65,537. This is a capacity test only. A single unwrapped field may fit. A snapshot needs a bound that includes escaping and metadata. `MEDIUMTEXT` permits 16,777,215 bytes and would fit the tested example. Keep each amendment attributable and preserve the previous clinical content. See V7.

**High 6 · Draft identity is unresolved.** [C06][rules] allows empty drafts. [SESSION][session] has no explicit publication or active flag. A slot count alone cannot distinguish a published session from a draft with slots. [PRESCRIPTION][rx] requires `ISSUED_AT`, and release visibility does not establish issue time. A persisted pre-issue draft needs an approved representation. Do not invent a sentinel date, change nullability or assume an external draft store. If the owner requires a new logical fact, route it back for explicit design approval.

**High 7 · Uniqueness alone cannot enforce the lifecycle.** Two distinct starts can describe overlapping intervals. Two accepted offers may have different acceptance times. A unique order/flag pair would reject the second historical version with a false flag. A unique slot reference would block reuse after cancellation. The CSV accurately records the approved candidate keys. The enforcement plan must also cover conditional uniqueness and lifecycle rules.

### Constraint coverage

The [integrity register][rules] governs. Its opening count of three conditional uniqueness rules does not enumerate all of the situations requiring uniqueness. Review at least C04, C19, C22, C40 and C41 by rule ID, alongside the interval rules. These are engineering recommendations for later design review. They introduce no new candidate keys or logical columns.

| Rule | What the mapping supports | What must still be demonstrated |
|---|---|---|
| C01–C05, L4 | 53 keys and all parent references. A nullable unique replacement reference fits C04 because multiple nulls are allowed. | Verify full keys and reject a repeated non-null replacement while accepting several pending requests. Preserve historical references and use zero child rows for an empty collection. |
| C06–C16 | Separate patient, actor, duty, affiliation, site and session references | Enforce lifecycle minima on transition, separate permissions and effective authority. Validate cross-hospital paths, no overlapping approved permanent terms, placement bounds and the practice/placement exclusive choice. A person FK proves identity only. |
| C17–C20 | Positive ordered bounds and the two session-scoped SLOT keys | Check the approved session modes, duration against the parent session, containment, exclusion of overlapping active and bookable sessions per doctor, blocks, one live slot claim and concurrent confirmed visits across slots. Keep cancelled visits retrievable, allow slot reuse and preserve historical session overlaps. |
| C21–C24, C41 | [At most one offer per request/slot pair][change] and one response position | Permit many declined attempts. Enforce at most one accepted offer per request and one successful successor per original. Check actor/time completeness, acceptance, patient and offered-slot agreement, distinct bookings, no cycles and atomic replacement. |
| C25–C30, C40 | At most one consultation per booking. [Versions keyed by order and number][report]. | Verify the treating doctor, actual patient, arrival duty and completion order. Reconcile clinical completion with booking outcome. Keep amendment provenance. Allow many historical reports, at most one current release per order, and require its release time. |
| C31–C32 | Separate quotes and receipts | Explicit currency presence when quoted, correct accounting grain and exact arithmetic. No fee sign or reverse currency implication added. |
| C33–C36 | [Required F65 pair and temporal keys][beds] | Validate branch, positive half-open intervals, no overlaps by stay or bed, one current bed per open stay, contiguous transfers and the responsible doctor. Match first and final endpoints to admission and discharge. Close occupancy atomically with discharge. |
| C37–C39 | Protected verifier storage and attributable events | Test access, report grains, retention, restart and fictional restore separately. No operational assurance follows from the type map. |

**Enforcement limits.** Both MySQL lines accept an unknown result from a row check. A time comparison alone cannot require a missing actor or timestamp. Use explicit presence tests. Checks cannot inspect other rows or tables. MySQL prohibits FK referential actions on columns used in row checks. Review that interaction for F34/F35 and C15 before choosing any action. No cascade policy is assumed.

[F65][f65] must match **one ordered pair** from OCCUPANCY to BED, with both WARD_CODE and BED_NUMBER required. If the parents are (W1, 01) and (W2, 02), checking the two columns independently admits the fictitious pair (W1, 02). The full reference rejects it. Mandatory components also close the partial-null escape allowed by MySQL. Both targets check InnoDB references immediately. Order related writes to keep parents present at each step, including historical parents under C02.

For a rule scoped to certain rows, consider a unique index on a deterministic expression that returns the identity for qualifying rows and null otherwise. Examples are the request for an accepted offer and the order for a current release. Functional key parts use hidden generated columns and cannot serve as FK parts. Assess that physical approach separately. An ordinary unique key that includes a nullable exit time permits multiple open intervals. For competing writers, coordinate on stable parent records in a consistent order, recheck the current state inside the transaction and test rollback. Locking a slot alone cannot protect a doctor across two different slots. See V8–V9.

### Medium

**Medium 1 · Key capacity and row capacity are separate.** At four bytes per character the widest key is [ACCOUNT.LOGIN][login] at 1,280 bytes. Each of the DOCTOR_QUALIFICATION, HOSPITAL_PREFERENCE and CONSULTATION_SYMPTOM primary keys needs up to 1,276 bytes, from `(64 + 255) × 4`. The next largest, DUTY_PERMISSION, needs 656 bytes. All 53 fit the DYNAMIC 16 KiB and 8 KiB key limits of 3,072 and 1,536 bytes. Four exceed the limits at 4 KiB (768 bytes) or with COMPACT/REDUNDANT (767 bytes). A unique prefix changes collision behavior. FK prefix indexing is unsupported.

**New row-size finding.** [HOSPITAL][hospital] has the largest estimated server row budget. Nine variable character columns allow 2,121 characters, or 8,484 bytes. Add 17 length bytes and budget 12 for the `TEXT` descriptor to reach approximately **8,513 bytes**. This screens below the 65,535-byte server limit but can exceed the roughly half-page local record budget even at 16 KiB. DYNAMIC can move long values off-page. This estimate does not predict an insertion failure. Test wide multilingual fixtures and page overflow later. Store complete primary keys deliberately because secondary records also carry primary key data. See V2–V3.

**Medium 2 · Names, input limits and conversion.** A case-insensitive comparison of 198 distinct table and column names with the two full keyword lists found exactly two reserved names, [GRANT][grant] and [CHANGE][change]. Quote identifiers consistently with backticks and preserve case across platforms. Maximum current table and column name lengths are 24 and 23, below the 64-character limit. Check future generated object names separately. Table-name case depends on platform and instance settings, independently of data collation.

Retain `utf8mb4` through client, connection, results and columns. `VARCHAR` lengths count characters. Even strict mode can discard excess trailing spaces. Validate length before conversion. Test 64-character references, 320-character login/email fields, 40-character phones, 512-character streets, 255-character labels and 100-character categories with representative inputs. The verifier budget is 512 **bytes**. There are no approved examples of maximum-length inputs or an encoded verifier specification to establish that these sizes suffice. Test only synthetic verifier bytes. Apply L2 to incomplete names and addresses. No contact uniqueness is implied. Check `EXPERIENCE` and `DOSE`, `FREQUENCY` and `DURATION` as single labels, `RESPONSE` as a category, and result narratives as byte-limited text. Keep the scope of structured observations unchanged. See V4.

**Medium 3 · FK evidence can be undercounted.** [C02][c02] stops at F66. A blank line at [FK register line 73][actors] separates five later rows from the first Markdown table. A table-only importer could count 66. The corrected signatures, L4 and mapping agree on F67 BLOCK.RECORDED_BY, F68 HOSPITAL_SETTING_HISTORY.EDITOR, F69 AFFILIATION_REVIEW.REVIEWER, F70 CONSULTATION_AMENDMENT.AUTHOR and F71 CHANGE.DECIDED_BY. All five target PERSON.PERSON_CODE. Only F71 is optional among them. Keep F29 as a distinct staff reference. Require the exact ID set F01–F71 and group both F65 components together.

**Medium 4 · Older trace tables omit later decisions.** The [conceptual register][attributes] has 166 source occurrences. The [160-row worksheet][worksheet] and [validation summary][summary] omit six entries from that count. All six are present in the mapping. No new attribute is needed.

| Source addition | Destination and mapping CSV line |
|---|---|
| Hospital setting event code | [T15 SETTING_EVENT_CODE][t15] · 81 |
| Affiliation review event code | [T23 REVIEW_EVENT_CODE][t23] · 126 |
| Accepted offer time | [T29 ACCEPTED_AT][t29] · 174 |
| Consultation amendment code | [T33 AMENDMENT_CODE][t33] · 192 |
| Report version and current status | [T39 VERSION_NUMBER and IS_CURRENT_RELEASED][t39] · 224–225 |

After resolving these six destinations, excluding three calculated values and expanding composites and collections, 185 distinct positions trace to source values. Add 72 FK components and subtract eight shared positions to recover all **249**. The [cardinality matrix][cardinality] distinguishes draft from published or issued minima for R17/R38. The [logical worksheet][worksheet] and [trace matrix][trace] show only the latter minimum. Apply C06. FR-35 still labels waiting open in the trace index, while C38 defines it as checked in without a started consultation. Keep that definition separate from H7 cutoffs.

**Medium 5 · Flag, ordinal and status domains.** All four `BOOLEAN` positions are integer aliases. Restrict values to zero and one, including the three [grant permissions][grant] and current-report flag. Unsigned line and version numbers accept 0 through 4,294,967,295. No first-number or gap convention follows. Avoid assuming that a required string is nonblank or that free text enforces a status transition. See V5.

### Low

**Low 1 · Avoid redundant indexes.** If all 53 candidate keys have indexes in the recorded order, the following 18 FK groups already occur as leading whole columns in one or more of those indexes.

`F02 F10 F11 F13 F16 F20 F22 F26 F36 F45 F48 F49 F51 F56 F58 F63 F64 F65`

F36 is covered twice. Keep both SLOT keys because each enforces a different identity. The offer primary key covers F45. F46 needs an index starting with the slot code. Of 53 remaining distinct FK column lists, F43 could reuse the nullable unique index for C04, leaving 52 to cover by other suitable indexes or InnoDB-created indexes. If temporal keys are enforced without physical unique indexes, revisit F64 and F65. These counts describe possible reuse. Check existing coverage before adding any indexes. See V8.

**Low 2 · Temporal key provenance.** [Closure rows][closures] use AK for all ten non-primary keys. [Expanded rows EX230–EX238][ex-occ] cite C03 for the two occupancy determinants. [FD203–FD208][fd-occ] correctly attribute their six retained arrows to C34–C35. Preserve the split of eight declared alternate keys and two derived temporal keys. The difference is attribution only. Use a separate errata list for this and Medium 3 and 4. Leave the baseline intact.

## Offline boundary tests

The Phase 1 checks and the independent validator agreed on the structure. All **84** synthetic Python assertions passed, including cases intended to demonstrate a failure of an unsafe approach. Four additional Node.js 24.22.0 assertions checked loss of precision and exact large-integer handling. These tests used synthetic values and no database connection.

| Group | Assertions | Examples and result |
|---|---:|---|
| Time | 25 | Adding 900,000,000 µs to 23:55:00.125001 reached 00:10:00.125001 next day and reversed exactly. A one-microsecond step crossed midnight. Repeated local 01:30 with offsets −04 and −05 was an hour apart. Tested an ambiguous time, a nonexistent time, UTC underflow, leap day, off-grid input and session bounds. |
| Numbers | 23 | Both signed decimal limits fit. A fifth nonzero fractional digit or a 16th integral digit did not. Two maximum amounts exceeded one column’s precision. Tested Boolean and ordinal limits, currency presence and duplicate fee aggregation. |
| Text | 15 | 16,383 four-byte characters plus three ASCII bytes fit `TEXT`. 16,384 four-byte characters did not. Also tested character budgets, UTF-8 spelling differences, binary length and snapshot encoding. Server collation behavior was checked against documentation. |
| Rules | 21 | Tested the four practice/placement combinations, nullable and conditional identities, fictitious ward/bed combinations, touching intervals, gaps, open stays and overlaps. Two intervals [0,10) and [9,20) have different starts yet conflict. |
| Node runtime | 4 extra | Reproduced timestamp and decimal loss above. `9007199254740993` lost a unit as a Number. The maximum unsigned 64-bit value survived integer parsing with BigInt. No MySQL driver was exercised. |

**What failed or remains unproven.** All structural checks passed against the frozen baseline. The legacy trace counts and rule labels disagree as documented. Millisecond and floating-point transport, an unbounded snapshot in one `TEXT`, and four full keys under the smaller index limits fail their respective stress cases. Actual constraint behavior, online settings, statement execution, concurrency, backup and recovery remain untested.

## Policy boundaries

| Policy | Preserved | Still requires an owner decision |
|---|---|---|
| H1 | Purpose-specific accounts, unique login; case-sensitive login equality approved | Accepted login formats, whitespace and Unicode normalization, plus context switching |
| H2 | Separate booking, reading and management permissions | Guest matching, guardian proof, expiry and revocation evidence |
| H3 | Hospital sessions follow placement to Unit | Future general OPD exceptions |
| H4 | At most one final response and one accepted offer per request, with booking history preserved | Active/bookable states, move authority, emergency exceptions, no-show timing and online attendance |
| H5 | Order-local report versions, amendment attribution and controlled release | Snapshot contents, upload scope, unsolicited results, correction and release authority |
| H6 | Quoted service value and multiple receipts remain separate | Fee timing, amounts and currencies, prepayments, refunds and overpayments |
| H7 | Exact C18 arithmetic, C34 half-open occupancy to seconds, C38 waiting and first completion | Input conventions, service date, reporting boundaries and other interval conventions |
| H8 | Dedicated history events, no added audit relation | Audit owner, evidence retention, backup and recovery targets |

## Engineering handoff

1. **Project owner** — D1, D2 and D3 case-sensitive login equality are approved. Resolve D4 whitespace handling, D5 Unicode normalization and accepted formats, D6 credential-verifier format/capacity, then the remaining C rows above. Escalate any required logical change before modifying the mapping. The proposed adjustments in this report are separate from the frozen design.
2. **Database and application engineers** — Validate MySQL 9.7 LTS as the primary target and 8.4 LTS as fallback, confirm full-key capacity, value and time transport, error handling and a rule-by-rule enforcement plan. For each rule, name the enforcing component and give one acceptance case and one rejection case. After separate implementation approval, synchronize any authorized mapping changes and rerun the structural checks.
3. **Independent reviewer** — Require unchanged baseline evidence, resolution of high-risk items, 9.7/8.4 compatibility evidence and explicit authorization before moving to Phase 2. Later, separately authorized tests should use disposable instances of both target versions, verify all FK and key metadata, round-trip boundary values and exercise concurrent booking and failed transfer rollback.

**Local evidence.** On the Apple Silicon Mac, macOS 27.2.1 and Git 2.50.1 were available. The local server executable and client report Homebrew MySQL 26.7.0. The live process uses that executable and listens on IPv4 loopback at 3306 and 33060. The [Phase 1 environment check][review] also records the local sockets and Workbench installation. No server login, SQL, DDL, installation or database modification occurred. The primary checkout’s staged work was left in place. This review makes no change to the mapping, baseline or Phase 1 review.

## Evidence and version scope

### Repository evidence

Links pin the reviewed revisions. Line numbers refer to the text files with their header rows included.

- **Scope and entities** — [Requirements][requirements], [conceptual report][concept], [entities][entities], [attributes][attributes], [relationships][relationships] and [participation][cardinality].
- **Logical evidence** — [Text schema][schema], [mapping worksheet][worksheet], [relation signatures][rr], [primary and alternate keys][keys], [foreign keys][fk], [integrity rules][rules], [L1–L4 and H1–H8][policies], [trace matrix][trace] and [validation summary][summary].
- **FD evidence** — [Correction decisions][decisions], [FD register][fdreg], [key closures][closures], [minimal cover][cover], [exceptions][exceptions], [expanded basis][expanded] and [normalization report][bcnf].
- **Physical proposal** — [README][readme], [relation sheets][sheets], [mapping CSV][csv] and [Phase 1 review][review].

### Official MySQL references

The version links below point to the Oracle MySQL Reference Manual for each release line. The [26.7.0 release notes](https://dev.mysql.com/doc/relnotes/mysql/26.7/en/news-26-7-0.html) identify the July 2026 build. Recommendations based on project policy and synthetic counterexamples apply to both targets unless a difference is identified here. This is a documentation comparison. The live service was identified using local process and executable information. No online behavior was tested.

| Topic | Version scope and consequence | Manual sections by version |
|---|---|---|
| **V1** | **Release-specific.** 8.4 is an LTS line. 26.7.0 introduced calendar versioning. Its number alone does not imply an upgrade path. 26.7 enforces inline references and allows implicit parent primary keys. 8.4 ignores inline references. Use explicit table-level references. | Release model [8.4](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/mysql-releases.html) · Reference syntax [8.4](https://dev.mysql.com/doc/refman/8.4/en/ansi-diff-foreign-keys.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/ansi-diff-foreign-keys.html) |
| **V2** | **Both, configuration-dependent.** InnoDB defaults to 16 KiB pages and DYNAMIC. Page size is set at instance initialization. Verify effective settings before relying on key limits. Do not reconfigure the existing instance. | Index limits [8.4](https://dev.mysql.com/doc/refman/8.4/en/innodb-limits.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/innodb-limits.html) · Page settings [8.4](https://dev.mysql.com/doc/refman/8.4/en/innodb-parameters.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/innodb-parameters.html) · Row formats [8.4](https://dev.mysql.com/doc/refman/8.4/en/innodb-row-format.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/innodb-row-format.html) |
| **V3** | **Both.** The 65,535-byte server row calculation and local InnoDB page limit are distinct. Long variable values can move off-page with DYNAMIC, leaving a 20-byte pointer. Secondary entries include the primary key. | Row limits [8.4](https://dev.mysql.com/doc/refman/8.4/en/column-count-limit.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/column-count-limit.html) · Secondary indexes [8.4](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/innodb-index-types.html) · Storage costs [8.4](https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/storage-requirements.html) |
| **V4** | **Both, environment-sensitive.** The two reserved names and length limits agree. Object name case varies by host and configuration. The proposed Unicode binary collation uses NO PAD for stored strings. Transmission and excess-input handling need separate checks. | Reserved words [8.4](https://dev.mysql.com/doc/refman/8.4/en/keywords.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/keywords.html) · Quoting [8.4](https://dev.mysql.com/doc/refman/8.4/en/identifiers.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/identifiers.html) · Name lengths [8.4](https://dev.mysql.com/doc/refman/8.4/en/identifier-length.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/identifier-length.html) · Name case [8.4](https://dev.mysql.com/doc/refman/8.4/en/identifier-case-sensitivity.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/identifier-case-sensitivity.html) · Unicode width [8.4](https://dev.mysql.com/doc/refman/8.4/en/charset-unicode-utf8mb4.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/charset-unicode-utf8mb4.html) · Comparison weights and NO PAD [8.4](https://dev.mysql.com/doc/refman/8.4/en/charset-unicode-sets.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/charset-unicode-sets.html) · Trailing spaces [8.4](https://dev.mysql.com/doc/refman/8.4/en/char.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/char.html) · Connection encoding [8.4](https://dev.mysql.com/doc/refman/8.4/en/charset-connection.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/charset-connection.html) |
| **V5** | **Both.** Use fixed point for stored amounts. Strict mode alone cannot prevent fractional rounding. Unsigned ordinals and durations have finite ranges. BOOLEAN is a tiny integer alias. | Fixed point [8.4](https://dev.mysql.com/doc/refman/8.4/en/fixed-point-types.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/fixed-point-types.html) · Rounding [8.4](https://dev.mysql.com/doc/refman/8.4/en/precision-math-expressions.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/precision-math-expressions.html) · Integer ranges [8.4](https://dev.mysql.com/doc/refman/8.4/en/integer-types.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/integer-types.html) · Booleans [8.4](https://dev.mysql.com/doc/refman/8.4/en/numeric-type-syntax.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/numeric-type-syntax.html) |
| **V6** | **Both, mode-sensitive.** DATETIME supports up to six fractional digits. Both manuals give the fractional range from 1000-01-01 00:00:00.000000 to 9999-12-31 23:59:59.499999. Excess precision can round silently. TIME_TRUNCATE_FRACTIONAL substitutes truncation. Neither meets C18 for off-grid inputs. Use the integer ranges in V5. | Temporal range [8.4](https://dev.mysql.com/doc/refman/8.4/en/datetime.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/datetime.html) · Fractions [8.4](https://dev.mysql.com/doc/refman/8.4/en/fractional-seconds.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/fractional-seconds.html) · Modes [8.4](https://dev.mysql.com/doc/refman/8.4/en/sql-mode.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/sql-mode.html) · Time arithmetic [8.4](https://dev.mysql.com/doc/refman/8.4/en/date-and-time-functions.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/date-and-time-functions.html) |
| **V7** | **Both.** TEXT and MEDIUMTEXT have byte limits. Prove the maximum encoded size before selecting one for a snapshot. | String types [8.4](https://dev.mysql.com/doc/refman/8.4/en/string-type-syntax.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/string-type-syntax.html) · Byte limits [8.4](https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/storage-requirements.html) |
| **V8** | **Both.** Matching numeric width and sign, and matching character set and collation for text, are required. Parent and child string lengths may differ in MySQL. The mapping uses equal lengths throughout. A child index must begin with the ordered FK columns. InnoDB can supply a missing index. Nullable uniqueness and functional key restrictions matter for filtered rules. | Foreign keys [8.4](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/create-table-foreign-keys.html) · Unique and functional indexes [8.4](https://dev.mysql.com/doc/refman/8.4/en/create-index.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/create-index.html) |
| **V9** | **Both.** Row checks permit true or unknown and cannot contain subqueries or read other tables. Foreign key actions restrict checks on shared columns. Cross-row invariants need a reviewed transaction protocol. | Row checks [8.4](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/create-table-check-constraints.html) · Locking reads [8.4](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html) / [26.7](https://dev.mysql.com/doc/refman/26.7/en/innodb-locking-reads.html) |

[actors]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/04_Foreign_Key_Register.md?plain=1#L71-L78
[arrangement]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L117-L125
[attributes]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/03_Entity_and_Attribute_Register.md
[baseline]: https://github.com/shahabofficialkhan/medicore-prototype/tree/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms
[bcnf]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/05-normalization/README.md
[beds]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L232-L250
[c02]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/05_Integrity_Constraints_Register.md?plain=1#L8
[cardinality]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/05_Cardinality_and_Participation_Matrix.md
[change]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L159-L174
[closures]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/02_Key_Closures.csv
[concept]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/07_Conceptual_Design_Report.md
[cover]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/03_Minimal_Cover.csv
[csv]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv
[decisions]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/00_Correction_Decisions.md
[entities]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/02_Entity_Identification_and_Clarification.md
[ex-occ]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/05_Expanded_FDs.csv?plain=1#L231-L239
[exceptions]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/04_Exceptions_and_Validation.md
[expanded]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/05_Expanded_FDs.csv
[f65]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L242-L249
[fd-occ]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/03_Minimal_Cover.csv?plain=1#L204-L209
[fdreg]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/04-dependencies/01_Functional_Dependency_Register.md
[fk]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/04_Foreign_Key_Register.md
[grant]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L19-L29
[guide]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/README.md
[history]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L192-L197
[hospital]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L69-L78
[keys]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/03_Primary_Key_Register.md
[login]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L10-L15
[manifest]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/SHA256SUMS
[mapping-commit]: https://github.com/shahabofficialkhan/medicore-prototype/commit/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab
[notes]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L180-L189
[payment]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L202-L207
[policies]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/05_Integrity_Constraints_Register.md?plain=1#L53-L64
[pr]: https://github.com/shahabofficialkhan/medicore-prototype/pull/17
[quote]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L149-L158
[readme]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/README.md
[relationships]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/02-conceptual/04_Relationship_Register.md
[report]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L223-L231
[requirements]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/01-requirements/Requirements.md
[review]: https://github.com/shahabofficialkhan/medicore-prototype/blob/39dea63ff1e7f7892337140bfb9dc25b0eb39a78/docs/reviews/SWCare-Phase-1-MySQL-Mapping-Review.md
[review-commit]: https://github.com/shahabofficialkhan/medicore-prototype/commit/39dea63ff1e7f7892337140bfb9dc25b0eb39a78
[rr]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/02_Relation_Register.md
[rules]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/05_Integrity_Constraints_Register.md
[rx]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L208-L211
[schema]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/SWCare_Relational_Schema.md
[session]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L137-L144
[sheets]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/relations.md
[slots]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L145-L148
[summary]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/09_Logical_Design_Validation_Report.md?plain=1#L11
[t15]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L81
[t23]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L126
[t29]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L174
[t33]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L192
[t39]: https://github.com/shahabofficialkhan/medicore-prototype/blob/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql/mapping.csv?plain=1#L224-L225
[trace]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/08_Requirement_Traceability_Matrix.md
[worksheet]: https://github.com/shahabofficialkhan/medicore-prototype/blob/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms/03-logical/01_Conceptual_to_Relational_Mapping.md
