# SWCare Phase 1.1 — Owner Decision Register

**Status as of 13 December 2026**  
**Review branch:** `review/swcare-phase-1-1-physical-mapping`  
**Related review:** [Phase 1.1 — Physical Mapping Decisions and Revalidation](SWCare-Phase-1.1-Physical-Mapping-Review.md)  
**Frozen logical baseline:** [`b4df3aa`](https://github.com/shahabofficialkhan/medicore-prototype/tree/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms)  
**Mapping baseline:** [`00d0bab`](https://github.com/shahabofficialkhan/medicore-prototype/tree/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql)

This register records explicit project-owner approvals. It separates approved decisions from technical recommendations and unresolved questions. An approval here does **not** authorize DDL generation, SQL execution, installation or upgrade, changes to a live database, pull-request merging, or deployment.

## Approved decisions

### D1 — MySQL compatibility target

**Status: APPROVED · 13 December 2026**

| Item | Approved decision |
|---|---|
| Primary compatibility target | **MySQL 9.7 LTS** |
| Compatibility fallback | **MySQL 8.4 LTS** |
| Existing local development server | Retain MySQL **26.7.0 Innovation** for now; it is not the primary compatibility target |
| Storage engine | InnoDB |
| Foreign-key declaration style | Explicit table-level foreign-key constraints with ordered parent columns |

**Conditions and boundaries**

- Check any course, instructor or hosting requirement before selecting the release for grading or deployment.
- Full physical compatibility with the selected MySQL 9.7 patch remains to be verified.
- Do not install, upgrade, downgrade, or reconfigure the existing local server under this approval.
- Retain explicit table-level foreign keys so that enforcement does not depend on version-specific inline `REFERENCES` behavior.

### D2 — Identifier length and equality policy

**Status: APPROVED · 13 December 2026**

| Item | Approved decision |
|---|---|
| Identifier representation | `VARCHAR(64)` |
| Scope | All **107** attributes classified as Identifier in the Phase 1 mapping |
| Identifier collation | `utf8mb4_0900_bin` |
| Equality | Case-sensitive, exact comparison under the approved collation |
| Leading zeros | Preserve |
| Prefixes and hyphens | Preserve |
| Automatic case conversion | Do not apply |
| Automatic trimming | Do not apply |
| Key and FK scope | Preserve the approved primary keys, candidate keys, composite uniqueness scopes, and matching FK definitions |

**Implementation interpretation**

- Identifiers remain text values; do not convert them to numeric types.
- Preserve the supplied identifier spelling, including prefixes, hyphens and leading zeros.
- Do not introduce case-folding or whitespace-trimming behavior in the application before lookup, comparison or persistence.
- Preserve existing scope distinctions, including hospital-local registration references and ward-local bed numbers. This decision creates no new uniqueness rule.
- Keep every referencing and referenced identifier definition compatible in type, length, character set and collation.

**Scope limitation**

This approval applies only to attributes classified as **Identifier** in the mapping. It does not decide equality for `ACCOUNT.LOGIN`, keyed descriptive labels, categories, currencies, email addresses or free text. Those domains require their own decisions.

**Mapping impact**

The reviewed `mapping.csv` already assigns `VARCHAR(64)` and `utf8mb4_0900_bin` to all 107 Identifier attributes. No mapping CSV, relation-sheet, key-register, foreign-key-register or logical-schema change is required for D2. The approval is recorded in the implementation README and this register.

### D3 — Login case-sensitivity policy

**Status: CASE-SENSITIVITY APPROVED · 13 December 2026**

**Owner-approved decision**

- `ACCOUNT.LOGIN` equality is **case-sensitive**.
- Two login values that differ only by letter case are distinct for lookup and the unique alternate key.
- Do not lowercase or case-fold login values before persistence, lookup or comparison.

**Current physical mapping retained provisionally**

- `ACCOUNT.LOGIN`: `VARCHAR(320)`, candidate key, currently mapped with `utf8mb4_0900_bin`.
- `ACCOUNT.CREDENTIAL_PROOF`: `VARBINARY(512)`.

**Technical assessment of the current collation**

The MySQL 9.7 manual documents `utf8mb4_0900_bin` as a `NO PAD` collation whose collating weight is the `utf8mb4` encoding bytes. It therefore supports the approved case-sensitive behavior, but it also makes trailing spaces significant and distinguishes different encoded Unicode sequences. The Phase 1.1 review notes that composed and decomposed spellings can compare differently. The owner's approval covers case sensitivity only; it does not approve a whitespace or Unicode-normalization policy. See the [MySQL 9.7 Unicode collation reference](https://dev.mysql.com/doc/refman/9.7/en/charset-unicode-sets.html) and [binary collation comparison reference](https://dev.mysql.com/doc/refman/9.7/en/charset-binary-collations.html).

The 320-character login width can require up to 1,280 bytes under `utf8mb4`. The independent review found that the full key fits the documented DYNAMIC key limits with 8 KiB or 16 KiB InnoDB pages, but not the smaller 4 KiB/COMPACT cases. The actual selected server configuration still needs verification.

**Still requiring a separate decision or technical verification**

- Whether leading/trailing whitespace is rejected at input or treated as part of the login.
- Whether Unicode normalization is applied (and, if so, which form) while preserving case.
- Accepted login formats; the requirements specify a unique login identifier but do not say it must always be an email address.
- The credential-verifier algorithm, encoding and parameters.
- Whether the maximum encoded verifier fits the proposed 512-byte `VARBINARY` capacity.
- Lossless login transport and comparison behavior across the application driver and MySQL 9.7.

**Credential protection boundary**

The logical requirements say stored credentials must not reveal original passwords and must be excluded from profile exports, dashboards and reports (NFR-02). OWASP recommends slow, salted password hashing and identifies Argon2id as its preferred choice. Treat this as an engineering recommendation, not an owner-selected algorithm: choose a vetted password-hashing library and parameters, then measure the maximum encoded verifier in bytes before approving `VARBINARY(512)`. Do not store plaintext passwords or assume that 512 bytes is sufficient without the actual verifier format. See the [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

D3's case-sensitivity component is approved. The remaining login-input and credential-storage questions stay open. No credential format, whitespace rule or Unicode normalization rule is invented by this register.

## Other unresolved owner and engineering decisions

| Topic | Current status | Required next step |
|---|---|---|
| D4 — Login whitespace | Open | Decide whether leading/trailing whitespace is rejected or treated as significant. The current `NO PAD` collation treats trailing spaces as significant. |\n| D5 — Login Unicode and format | Open | Decide normalization/equivalence and accepted login formats; the requirements do not restrict login to email. Preserve the approved case-sensitive rule. |\n| D6 — Credential verifier | Open | Select a vetted password-hashing algorithm and parameters; verify the maximum encoded verifier length in bytes against `VARBINARY(512)`. Keep plaintext out of storage and outputs. |\n| H6 — Money | Open | Approve monetary scale, currency vocabulary and handling of nonrepresentable inputs, refunds and overpayments. |
| H7 — Reporting time | Partially settled | C18 exact elapsed-time arithmetic is settled; approve source-time conventions, reporting zone, service-date basis and reporting boundaries. |
| Clinical amendment history | Open | Decide whether prior version stores one field or a complete snapshot; bound the serialized representation before selecting storage capacity. |
| Session and prescription drafts | Open | Identify authoritative publication/bookability and issuance signals without changing approved nullability absent separate approval. |
| Effective MySQL environment | Not verified | With separate permission, inspect effective page size, row format, SQL modes, identifier case behavior, connection encoding and time zone. |
| Conditional and cross-row constraints | Enforcement plan outstanding | Assign each rule to its enforcing component and define acceptance and rejection tests. |

## Change control and safety boundary

1. Record each new owner approval here before treating it as settled.
2. If an approval changes a logical attribute, key, relationship, nullability or business rule, stop and request a separate logical-design review. Do not silently alter the frozen baseline.
3. Reconcile any authorized physical mapping change across the CSV, relation sheets and README, then repeat structural validation.
4. Keep Phase 2 DDL on hold until the remaining decisions, physical compatibility checks and enforcement plan are reviewed and separately authorized.
5. Keep PR #17 and PR #18 in draft unless the project owner separately authorizes a status change.

**Current state:** D1 and D2 approved and recorded. D3 case-sensitive login equality approved. D4 whitespace handling, D5 Unicode normalization/accepted formats and D6 credential-verifier format/capacity remain open. H6, H7, clinical amendment history, draft lifecycle and enforcement decisions remain open. Phase 2 DDL remains on hold.
