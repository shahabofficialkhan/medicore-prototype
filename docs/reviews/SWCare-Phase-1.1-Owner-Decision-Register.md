# SWCare Phase 1.1 — Owner Decision Register

**Status as of 13 December 2026**  
**Review branch:** `review/swcare-phase-1-1-physical-mapping`  
**Related review:** [Phase 1.1 — Physical Mapping Decisions and Revalidation](SWCare-Phase-1.1-Physical-Mapping-Review.md)  
**Frozen logical baseline:** [`b4df3aa`](https://github.com/shahabofficialkhan/medicore-prototype/tree/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms)  
**Mapping baseline:** [`00d0bab`](https://github.com/shahabofficialkhan/medicore-prototype/tree/00d0bab74ca2e98c3df046ecc1f656a233ecf8ab/database/mysql)

This register records explicit project-owner approvals. It separates approved decisions from technical recommendations and unresolved questions. An approval here does **not** authorize DDL generation, SQL execution, installation or upgrade, changes to a live database, pull-request merging, or deployment.

## Approved decisions

### D1 — MySQL compatibility target

<badge>APPROVED · 13 December 2026</badge>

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

<badge>APPROVED · 13 December 2026</badge>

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

## Next owner decision

### D3 — Login equality and credential representation

<badge color="warning">OPEN</badge>

Current proposal in the Phase 1 mapping:

- `ACCOUNT.LOGIN`: `VARCHAR(320)`, candidate key, currently mapped with `utf8mb4_0900_bin`.
- `ACCOUNT.CREDENTIAL_PROOF`: `VARBINARY(512)`.

The owner must decide login comparison semantics separately from identifier semantics. The remaining questions include accepted login formats, case sensitivity, treatment of surrounding whitespace, Unicode equivalence/normalization, and whether the encoded credential verifier always fits the proposed byte limit. No answer is inferred by this register.

## Other unresolved owner and engineering decisions

| Topic | Current status | Required next step |
|---|---|---|
| H6 — Money | Open | Approve monetary scale, currency vocabulary and handling of nonrepresentable inputs, refunds and overpayments. |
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

**Current state:** D1 and D2 approved and recorded. D3 is the next owner decision. Phase 2 DDL remains on hold.
