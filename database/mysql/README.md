# SWCare — MySQL DDL & Database Implementation

**Phase 1 · Data type mapping for review**  
13 December 2026 · Owner-approved primary compatibility target: MySQL 9.7 LTS with InnoDB; MySQL 8.4 LTS remains a compatibility fallback. Existing local development server: MySQL 26.7.0 (Innovation). Runtime compatibility with 9.7 has not yet been tested.

Read the [43 relation sheets](relations.md) or filter the [249-column CSV](mapping.csv). Both follow the [approved textual schema](../../docs/dbms/03-logical/SWCare_Relational_Schema.md) and [closure inventory](../../docs/dbms/04-dependencies/02_Key_Closures.csv) at [b4df3aa](https://github.com/shahabofficialkhan/medicore-prototype/tree/b4df3aaf4be81941b257171b3f10ab5ac4d45672/docs/dbms). The separate SQLite demo remains outside this mapping.

## What is fixed

The 43 primary keys, eight declared alternate keys and two derived occupancy keys give 53 candidate keys. In the CSV, AK1#2 means the second component of the first alternate key. Temporal keys use the same numbering. A blank key cell means the attribute belongs to no candidate key.

The schema supplies 203 required and 46 nullable positions. The 71 FK groups use 72 source columns because F65 references both parts of BED. Each source matches its target in type and collation. No default values, automatic identifiers, referential actions or new uniqueness rules are proposed.

## Physical mapping decisions before DDL

The table distinguishes owner-approved decisions from remaining proposals. Approval records the intended mapping; it does not authorize DDL, SQL execution, installation or changes to the local database.

| Domain | Proposed representation | Review decision |
|---|---|---|
| Identifier | VARCHAR(64) for all 107 identifier attributes | **Owner-approved (13 Dec 2026):** retain 64-character text identifiers; preserve prefixes, hyphens and leading zeros; compare case-sensitively; do not auto-convert case or trim. Preserve existing global and composite uniqueness scopes and exact FK type/length/character-set/collation matching. |
| Text comparison | utf8mb4 with utf8mb4_0900_bin | **Partially decided:** this collation and exact case-sensitive comparison are approved for the Identifier domain only. Login equality, keyed labels, currency vocabulary and Unicode normalization remain open; do not generalize the identifier approval to all text. |
| Login and credential | VARCHAR(320) and VARBINARY(512) | Confirm login format and maximum encoded verifier size. Credential proof holds a verifier only. |
| Contact and address | VARCHAR(40) phones, VARCHAR(320) emails, VARCHAR(512) street, VARCHAR(255) city and postal details | Preserve international prefixes and formatting. Character budgets do not validate contact syntax. |
| Instant | DATETIME(6) on a shared UTC timeline | Convert before storage. DATETIME alone carries no time zone. Reject ambiguous or unrepresentable inputs before conversion. H7 reporting boundaries remain open. |
| Slot duration | BIGINT UNSIGNED in whole microseconds | C18 requires exact elapsed time. Confirm a microsecond input grid. Never round an off-grid instant. Slot end minus duration must recover start exactly across midnight and offset changes. |
| Bed timeline | DATETIME(0) for admission, transfer and discharge | C34 requires whole seconds for occupancy. Matching stay precision is proposed to align endpoints. Reject fractional values before storage. Adjacent half-open intervals may share a boundary. |
| Birth | DATE | A calendar date has no time or offset. |
| Money and currency | DECIMAL(19,4) and VARCHAR(16) | Allow 15 integral and four fractional digits. Confirm scale and currency vocabulary under H6. No default currency, rounding rule or refund policy is implied. |
| Flag and ordinal | BOOLEAN for four flags, INT UNSIGNED for version and line numbers | MySQL treats BOOLEAN as a tiny integer. A later constraint must restrict flags to the intended two values. Confirm numbering conventions separately. |
| Category and label | VARCHAR(100) for statuses and roles, VARCHAR(255) for descriptive labels | Confirm RESPONSE fits a single category and EXPERIENCE is a summary. DOSE, FREQUENCY and DURATION remain single directions. No new enumerations. |
| Narrative | TEXT, up to 65,535 bytes | Confirm size for notes, results and prior-version content. OBSERVATIONS remains one note. Structured vital trends require a separate scope decision. |

For example, a 15-minute slot uses 900,000,000 microseconds. A start at 23:55:00.125000 gives an end at 00:10:00.125000 the next day. This illustrates exact C18 arithmetic without choosing a default duration.

## Owner approvals recorded

The project owner has approved **MySQL 9.7 LTS** as the primary compatibility target, **MySQL 8.4 LTS** as the compatibility fallback, and the existing local **26.7.0 Innovation** installation as the development environment. The owner has also approved `VARCHAR(64)` and `utf8mb4_0900_bin` with exact, case-sensitive handling for all 107 Identifier attributes. The mapping CSV already reflects these identifier settings.

The owner has additionally approved **case-sensitive equality for ACCOUNT.LOGIN**: values that differ only by case are distinct, and the application must not lowercase or case-fold logins. `ACCOUNT.LOGIN` remains mapped as `VARCHAR(320)` with `utf8mb4_0900_bin` provisionally. Accepted login formats, whitespace handling, Unicode normalization and the maximum encoded `CREDENTIAL_PROOF` size remain open for technical verification. See the [Phase 1.1 owner decision register](../../docs/reviews/SWCare-Phase-1.1-Owner-Decision-Register.md) for scope and conditions. These approvals do not authorize DDL, SQL execution, installation, server reconfiguration or deployment.

## Review boundary

[H1–H8](../../docs/dbms/03-logical/05_Integrity_Constraints_Register.md) remain open where documented. The [BCNF verdict](../../docs/dbms/05-normalization/README.md) applies to the approved FD basis. This mapping has no SQL scripts. Final DDL awaits mapping review, team authorization and any required formal GitHub approval. Executing SQL against an existing database requires separate permission. Keep future MySQL scripts inside this directory.

MySQL reference material covers [fractional seconds](https://dev.mysql.com/doc/refman/8.4/en/fractional-seconds.html), [date and time types](https://dev.mysql.com/doc/refman/8.4/en/datetime.html), [fixed-point types](https://dev.mysql.com/doc/refman/8.4/en/fixed-point-types.html) and [Unicode collations](https://dev.mysql.com/doc/refman/8.4/en/charset-unicode-sets.html).
