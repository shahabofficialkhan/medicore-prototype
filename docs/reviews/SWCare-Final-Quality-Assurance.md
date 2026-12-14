# SWCare · Final quality assurance

14 December 2026 · [Database baseline 5276678](https://github.com/shahabofficialkhan/medicore-prototype/pull/20) · [Security and recovery checkpoint](https://github.com/shahabofficialkhan/medicore-prototype/commit/d82c41d1ffbfad4f5d256c31d6dd0eb071424177) · [Reporting checkpoint](https://github.com/shahabofficialkhan/medicore-prototype/commit/ab507b56d05213d7ed21124752f8bc818cabdd64)

**Assessment.** Ready for a local academic demonstration on MySQL 26.7.0. External release still needs authenticated service integration and policy decisions. The QA branch is based on the verified database commit. No application code, live database, existing account, repository visibility or frozen logical file was changed.

[Academic submission](SWCare-University-Submission.md) · [12-minute demonstration and viva](SWCare-Workbench-Demo.md) · [Design audit](SWCare-Frontend-Design-Audit.md) · [Permission contract](../../database/mysql/qa/README.md)

## What changed

PR #20 already supplied DDL, a seed, four concurrency scenarios and a same-server schema restore. Gaps included owner-context execution, missing role tests, an unchecked hospital state in staff authorization, a narrow note amendment interface, missing scoped hospital and bed reads, and a daily report that materialized visit history. The old [database handoff](SWCare-Final-Database-Handoff.md) describes that checkpoint. The following updates apply only to this branch.

- Added an active hospital check to staff authorization, a hospital-wide administrator guard and atomic preference plus audit insertion. A duplicate event rolls back the new preference.
- Added scoped movements and bed availability, and a hospital summary with separate counts for organizational facts and period activity. Waiting requires arrival without a consultation. The summary counts all booking records including superseded ones separately from completions.
- Preserved existing amendment calls and added complaint, observation, plan and follow-up corrections under the same visit lock. The field allowlist excludes visibility changes. Reject whitespace-only reasons and prescription directions. Preserve the prior release state and reset the corrected visit to private.
- Added restricted installation templates, a fixed-profile credential verifier and two-instance restore validation. No runtime grants were applied to the existing app or any pre-existing identity.
- The unchanged design contains 43 relations, 249 columns, 53 candidate keys, 71 FK groups and 209 minimal-cover FDs. Current physical totals are 31 enforced checks, seven conditional or nullable unique indexes, 28 procedures including internal helpers, 26 triggers and seven views. Only one nonunique performance index was added.

## Compatibility review

Only MySQL 26.7.0 was available locally. Both the Homebrew and /usr/local installations reported that version. No authorized 9.7 target was supplied. No installation was replaced. The following checks compare SQL constructs against the MySQL 9.7 reference. They are static assessments. MySQL 9.7 and fallback 8.4 remain unexecuted.

| Area | Review result |
|---|---|
| DDL and identifiers | Explicit InnoDB ALTER TABLE constraints reference complete keys. Omitting actions gives immediate restrictive behavior. Preserve quoted GRANT and CHANGE and exact table-name case on Linux. [Foreign keys](https://dev.mysql.com/doc/refman/9.7/en/create-table-foreign-keys.html) and [keywords](https://dev.mysql.com/doc/refman/9.7/en/keywords.html). |
| CHECK and NULL | Checks use row-local expressions, explicit paired NULL tests and mandatory columns. No cross-table subqueries in CHECK or explicit cascading action on checked children. UNKNOWN can pass a CHECK, so verify the explicit guards on every migration. [CHECK rules](https://dev.mysql.com/doc/refman/9.7/en/create-table-check-constraints.html). |
| Keys and collations | Functional key parts use parenthesized CASE expressions over local values. Inactive rows yield NULL. Hidden generated key parts are physical artifacts. utf8mb4_0900_bin uses NO PAD. A 320-character login can require 1,280 bytes. Keep DYNAMIC and 16 KiB pages for the tested configuration. [Index syntax](https://dev.mysql.com/doc/refman/9.7/en/create-index.html), [collations](https://dev.mysql.com/doc/refman/9.7/en/charset-mysql.html), [InnoDB limits](https://dev.mysql.com/doc/refman/9.7/en/innodb-limits.html). |
| Stored programs | Procedures use declared handlers, START TRANSACTION, SIGNAL and RESIGNAL. Client DELIMITER commands require script-aware execution. BEFORE triggers inspect OLD and NEW without starting transactions. Definer privileges must cover nested calls and trigger reads. [Procedures](https://dev.mysql.com/doc/refman/9.7/en/create-procedure.html), [triggers](https://dev.mysql.com/doc/refman/9.7/en/create-trigger.html), [execution context](https://dev.mysql.com/doc/refman/9.7/en/stored-objects-security.html). |
| Remaining gate | No incompatible construct identified in this review. Re-run the complete lab under the target's strict modes, case handling, binary logging, JSON_TABLE coercion, regex collation and account privileges. Recheck effective grants and query plans. |

## Integrity review

The [C01–C41 matrix](../../database/mysql/INTEGRITY.md) contains a row, acceptance case and rejection case for every rule. Below are enforcement boundaries after reviewing the DDL, triggers and calls. An acceptance case is not automatically an executed test.

| Rules | Database coverage | Remaining boundary |
|---|---|---|
| C01–06 | Primary, alternate and foreign keys, mandatory values, nullable replacement uniqueness and transactional creation of required children | Owner DML can bypass lifecycle procedures. Keep it out of runtime. |
| C07–10 | Separate time-limited rights, active purpose accounts, hospital and duty checks | Service must authenticate the person, verify guardian evidence and handle guest proof. |
| C11–14 | Hospital paths, reviewer permission, permanent-term serialization and placement validation on insert | No general affiliation edit endpoint. Revalidate updates under administrative locks and append the review record. |
| C15–20 | Session XOR, eligibility joins, timestamp bounds, exact slot duration, doctor serialization and conditional live uniqueness | Draft creation remains controlled. Publication conservatively checks schedule overlap even during temporary blocks. |
| C21–24, C41 | Offered slot matching, fresh replacement identity, attributed terminal response, single accepted offer and cancellation notice | Only patient final response is supported. Deliver notices separately. No general multi-offer or doctor-initiated resolution path. |
| C25–28 | Branch check-in, online exception, treating clinician, order of events and atomic completion | Independent in-person reception remains blocked. No automatic inpatient conversion. |
| C29–30, C40 | Append-only visit snapshots, private corrections, order-local versions and one current release | No authority to publish inferred from completion. No general prescription, symptom-set or report correction editor. |
| C31–32 | Positive PKR receipts, known-quote cap, immutable agreed fee and separate service and receipt periods | Collector access withheld. No settlement workflow. |
| C33–36 | Composite bed key, consistent branch, whole seconds, contiguous history, one current bed, failed move rollback and discharge | Service verifies responsible clinician's assignment. No prospective reservations. |
| C37–39 | Credential isolation in tested roles, scoped history, first completion and waiting reports, restart and separate-server recovery | End-user authentication, full read audit and production recovery procedures remain outstanding. |

## Security and authority decisions

[Roles](../../database/mysql/qa/roles.sql) are an allowlist. The [locked owner](../../database/mysql/qa/owner.sql) is distinct from migration and the four runtime pools. Tests checked all stored object definers and four temporary runtime users. Each performed an allowed workflow and was denied a foreign action, a helper, collector execution, credential selection, direct update and table creation. These are 24 denial probes plus scope-specific cases. The [credential test](../../database/mysql/credential.mjs) rejects X'00' and malformed verifiers. Active fixture accounts support procedure testing without giving them working passwords. A caller able to supply arbitrary IDs to definer routines is still dangerous. Never connect the browser directly.

| Open question | Decision and reason |
|---|---|
| Independent in-person check-in | FR-15 permits private practices, but A05 and FR-33 assign reception through hospital duties. No practice-to-staff relationship exists. Keep the branch path and online exception. Do not fabricate a hospital or self-check-in rule. |
| Delegate response | FR-09 allows authorized requests. FR-18 specifies patient response. MANAGE allows requesting a change. A delegate cannot impersonate the patient to finalize it. A dependent-only resolution path needs explicit policy. |
| Release and amendments | FR-21/22 are conditional. B01 requires attribution and controlled visibility. Keep explicit release separate and deny raw publication. Wider child correction policies remain open. |
| Hospital operations | FR-37 supports an audited preference addition. Roster decisions, staff activation and access reassignment still require an approved administrative workflow and audit scope. |
| Collection | The later sprint allowed recording receipts while the older D7 proposal only considered quoted value. Neither defines collector identity and authorization at independent sites. Preserve the procedure for controlled demonstrations and exclude it from all runtime grants. |

## Performance findings

[Workload](../../database/mysql/qa/plans.sql) · [Volume seed](../../database/mysql/qa/volume.sql) · [Before and after iterators](../../database/mysql/qa/iterators.txt)

The comparison used 960 historical visits plus four baseline appointments. It measured the same database before and after adding `ix_outcome_slot(OUTCOME,SLOT_CODE)`. The separate role run has 966 appointments after booking and replacement. The synthetic distribution is deliberately skewed. Single-run elapsed times do not establish production latency.

| Workload | Observed plan and action |
|---|---|
| Doctor availability | For four candidates, a 964-row appointment scan per candidate became a three-row covering lookup per candidate. Retain the new index. Reassess if almost all appointments are live. |
| Hospital dashboard | Waiting switched from the 964-row scan to three confirmed rows. The new scoped overview used the slot range. Separate aggregates avoid multiplying patients or clinicians by specialties. |
| Patient history | Reverse ix_appointment lookup by patient, two rows for P02. No extra index. |
| Doctor queue | After the change, three confirmed candidates and two sorted results. Keep slot and session date paths. |
| Registration | Full hospital and local-reference alternate key produced a constant lookup. |
| Ward and beds | Five occupancy rows warranted a small scan in the baseline. The capacity view materialized two ward rows. Preserve outer join semantics. No extra index justified. |
| Clinical history | Patient index selected two rows, then consultation lookup and completion sort. Empty released result is valid. Test denser longitudinal records before considering another key. |
| Financial reporting | Ranking materialized 961 rows for a single day. The direct aggregate used ix_slot. The compared aggregate shapes took 5.76 ms and 0.0329 ms in one run. First completion uses MIN per patient before the upper bound. Four time windows reconciled with the original ranked view. Receipts used ix_payment. Unknown fees remain NULL. |

The server's redundant-index report flagged CHANGE_SLOT's primary key, REPORT's version key and two OCCUPANCY temporal keys against conditional alternatives. None was removed. A common prefix with a nullable expression cannot substitute for unconditional uniqueness. Opposing transaction lock orders can still deadlock. Use bounded retries only after rollback and reference reconciliation.

## Evidence, failures and next step

- [112 core PASS entries](../../database/mysql/evidence.txt) include real two-waiter booking, payment, destination-bed, amendment and final-response cases. [31 additional PASS entries](../../database/mysql/qa/access-results.txt) cover security, dashboard, scoped reports, performance and separate-server restore. Counts describe output lines, not 143 independent requirements.
- The initial high-volume test reused a fixture identifier. Distinct QA identifiers fixed that collision. A first independent restore failed with error 1356 because a locked definer lacked SELECT during view reconstruction. Provisioning the owner and read grant before import fixed it. The final comparison matched booking references, patients, stays, occupied beds and branch history. No backup data was committed.
- The [showcase](../../database/mysql/qa/showcase.sql) executed using the CLI. Workbench GUI testing remains open. The SQLite snapshot passed 32/32 tests, npm run build and a headless local browser inspection. [Frontend audit](SWCare-Frontend-Design-Audit.md) records the simulated role boundary, mixed route context, mobile overflow and incomplete role-specific workflows.
- No published Antigravity integration was available for verification. No production database connection, synchronized writes, hosted deployment, live AI, backup retention policy or complete NFR-08 access log is claimed.

**Next action for Antigravity:** run an authenticated service-level booking, branch check-in and private completion against a new restricted QA installation, including wrong-role and revoked-access cases, before enabling any external access.
