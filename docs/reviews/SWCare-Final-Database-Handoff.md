# SWCare database handoff to Antigravity

14 December 2026 · `feature/swcare-final-database` · [SQL checkpoint](https://github.com/shahabofficialkhan/medicore-prototype/commit/ec5400f3a8ac8077984ee4f70965147d3326b5d6)

**Ready for local database integration.** The SQL runs against fictional records in a private socket-only sandbox. Next.js still uses SQLite. No account permissions, production data, frontend, hosted infrastructure or existing server configuration changed.

## Delivery

The [pinned sprint](SWCare-Final-Implementation-Sprint.md) groups phases 1.1–8 into one database batch. The following is a work breakdown for that batch. The [earlier review](SWCare-Phase-1.1-Physical-Mapping-Review.md) and [decision register](SWCare-Phase-1.1-Owner-Decision-Register.md) describe the pre-implementation state. The owner's subsequent database instruction authorized this demo. D1, D2 and case-sensitive login equality under D3 are approved. Other choices are delegated defaults.

| Work | Status and evidence |
|---|---|
| 1.1 mapping | [Decisions and installation](../../database/mysql/README.md), [249 columns](../../database/mysql/mapping.csv), [relation sheets](../../database/mysql/relations.md). The logical baseline at b4df3aa and its 209 minimal-cover dependencies remain unchanged. |
| 2 schema | [01_schema.sql](../../database/mysql/01_schema.sql) creates 43 InnoDB relations with 203 required and 46 optional columns, 43 PKs, 10 other candidate keys and 71 FK groups spanning 72 columns. |
| 3 integrity | [02_integrity.sql](../../database/mysql/02_integrity.sql), 31 enforced checks, 7 additional nullable or conditional unique indexes and 26 triggers. [C01–C41 matrix](../../database/mysql/INTEGRITY.md) distinguishes SQL and service obligations. |
| 4 transactions | [03_scheduling.sql](../../database/mysql/03_scheduling.sql) and [04_care.sql](../../database/mysql/04_care.sql) serialize writes and roll back failures. |
| 5 demo | [05_seed.sql](../../database/mysql/05_seed.sql) populates all 43 tables. All names, slots, charges and clinical entries are fictional. |
| 6 reporting | [06_reports.sql](../../database/mysql/06_reports.sql) and [07_queries.sql](../../database/mysql/07_queries.sql) complete the inventory of 7 views and 21 procedures. |
| 7 verification | [Test runner](../../database/mysql/verify.py), [credential sizing](../../database/mysql/credential.mjs) and [actual CLI results](../../database/mysql/evidence.txt). |
| 8 recovery and handoff | Restart and restore into a different fresh schema passed. Follow the [Workbench instructions](../../database/mysql/README.md) in numeric order. |
| 9–13 | Application integration, deployment and submission remain outside this database assignment. No live MySQL application endpoint is claimed. |

## Connection contract

Use a server-only driver with bound parameters and multi-statement execution disabled. These are proposed private configuration names for the adapter. The existing app does not consume them yet.

| Input | Contract |
|---|---|
| `SWCARE_DB_DRIVER` | Explicit `mysql` selection for the new adapter. Fail startup on connection errors. Never dual-write or silently fall back. |
| `SWCARE_MYSQL_SOCKET` | Absolute path to the private sandbox socket on the same Mac. No TCP listener. |
| `SWCARE_MYSQL_DATABASE` | Exact fresh demo schema printed by the setup procedure. Never select a test or restore schema for normal demos. |
| `SWCARE_MYSQL_USER`, `SWCARE_MYSQL_PASSWORD` | Supply privately via server configuration. Sandbox owner access is for bootstrap and verification only. Provision a restricted service identity before connecting the app. No grants or secrets ship here. |
| Session | Use utf8mb4, utf8mb4_0900_bin, strict SQL, UTC `+00:00`, autocommit on and a packet limit above the snapshot cap. Check `SELECT DATABASE(),VERSION(),@@time_zone,@@sql_mode` on checkout. Use uppercase physical table names and lowercase view names. Quote reserved names such as GRANT and CHANGE. |
| Values | IDs, logins, decimal amounts and BIGINT microseconds travel as strings. Preserve six fractional digits on UTC instants using driver date strings. No JS Date round-trip for these fields. Reject offsets without clear zone resolution, excess precision and invalid dates before binding. Bed events require exactly `YYYY-MM-DD HH:MM:SS` UTC. |
| Execution | One CALL per write with no surrounding transaction. Procedures set READ COMMITTED and own commit or rollback. Drain all result sets including final OK before returning the connection. Treat a returned row as provisional until the CALL succeeds. |

Grant only explicit EXECUTE on approved public entry points and narrowly scoped reads. Leave `claim_slot`, `require_actor`, `require_staff`, `require_patient_right` and `validate_money` inaccessible to the app. No raw writes, procedure creation or unrestricted base-table access. Use a dedicated low-privilege definer outside the disposable sandbox. Actor IDs must come from a verified server session. They are never authentication by themselves. Enforce rate limits, input lengths, purpose, hospital, branch and patient scope before calling or returning data. Treat the invalid seed credential sentinel as a hard denial.

## Schema paths and calls

Arguments below are positional. All references are caller-generated opaque strings except generated slot suffixes and notice UUIDs. Use a single authenticated request context.

- **T01–T06** connect PERSON, purpose-specific ACCOUNT, PATIENT, delegate grants, health items and notices. Match exactly one active account. `released_visits(actor,patient)` returns only explicitly released completed plans. Verify legal guardian status and consent separately. Booking authority cannot confer management or reading. No guest receipt without independently verified possession.
- **T07–T24** connect doctors to specialty, qualification, practice, blocks and hospital placement. Hospital → branch → unit → placement establishes branch scope. Staff → duty → permission establishes rights. Reference changes require an administrative transaction that locks affected doctors before changing eligibility, revalidates existing schedules and appends review or setting events. These are controlled seed inputs here. No general administrative edit API is provided.
- **T25–T26** use SESSION → SLOT. An authorized scheduler must create the draft after validating scope and limiting generated slot count. `publish_session(session,doctor,prefix)` creates prefix-1 onward. `block_doctor(block,doctor,start,end,reason)` prevents new claims. `v_eligible_session` is internal and includes drafts. Browse only `v_open_slot` filtered by doctor and setting. Publication conservatively rejects overlapping eligible published sessions even if temporarily blocked.
- **T27–T30** link appointment, change, offer and hospital registration. `book_slot(ref,slot,actor,patient,feeTextOrNull)` returns reference, outcome, slot, confirmation time, quote and currency. Retry the same payload and reference after an uncertain commit. Reconcile the returned outcome before showing confirmation. `request_change(request,ref,actor,action,reason,offerOrNull)` supports MOVE with one offer or CANCEL with none. `resolve_change(request,patient,accept,slotOrNull,newRefOrNull)` requires an active patient account. Only an accepted move supplies a slot and fresh reference. It carries forward the original quote. Delegate-only responses for dependents remain deferred. Deliver committed notices from the service.
- **T31–T34 and T36–T39** link one consultation per appointment to symptoms, amendments, findings, prescriptions, lines, orders and report versions. `check_in(ref,staff)` requires an in-person branch placement. `start_visit(visit,ref,doctor,complaint)` persists a private consultation. `complete_visit(visit,doctor,plan)` completes OPD without an admission or release. `issue_rx(rx,visit,doctor,lines)` takes a JSON array of objects with nonblank string fields `medicine`, `dose`, `frequency`, `duration`. `amend_visit(event,visit,doctor,reason,plan,findingOrNull,descriptionOrNull)` snapshots the prior visit, symptoms and identified dated findings before changing the plan and optional finding. Order by AMENDED_AT. Additional clinical edit types need equivalent snapshot handling. Release authority and report publication remain separate controlled workflows.
- **T35** records actual receipts. Restrict `record_receipt(receipt,booking,amountText,method)` to authorized collectors and verify ownership and location first. For `doctor_summary(doctor,lo,hi)` validate doctor scope and supply half-open UTC calendar bounds. Read three result sets for services, first completions and receipts. Filter internal views by authorized setting for branch-specific reporting. An empty sum is NULL.
- **T40–T43** use ADMISSION → OCCUPANCY → BED → WARD. `admit_patient(staff,stay,patient,branch,move,ward,bed,doctor,time)`, `transfer_patient(staff,stay,move,ward,bed,doctor,time)` and `discharge_patient(staff,stay,doctor,time)` require IPD permission and active professional account. Verify the responsible doctor's assignment in the service. Transfer keeps the stay reference. Query `v_stay_history` ordered by ENTERED_AT and `v_capacity` by branch. This is current-event recording, not future bed reservation.

## Failure handling and verification limits

Map SLOT_UNAVAILABLE and REFERENCE_CONFLICT to a conflict and refresh availability. SQLSTATE 45000 also covers denied actions and invalid input. Return a generic scoped error without leaking other patients or SQL details. Handle duplicate key 1062 by reconciling the reference. Retry deadlocks 1213 or lock timeouts 1205 only after a full rollback and bounded reconciliation. Do not blindly repeat receipt, amendment or movement writes after lost connections.

On MySQL 26.7.0 the final run verified competing bookings, partial receipts, bed moves and concurrent corrections with two observed lock waiters per case. A connection-local simulated clock exercised booking through check-in and private completion. The initial JSON collation failure and recovery metadata lookup failure were fixed before rerunning. Restart retained all base rows. Restore matched counts and row digests, object counts and a capacity query. This is fictional recovery evidence only. MySQL 9.7, 8.4, Workbench GUI, production security, full audit logging and application-level MySQL access remain unverified. Existing SQLite tests passed 32/32 and the separate baseline build passed.

**Next action for Antigravity** — use a restricted service identity to implement one server-only availability → booking → receipt lookup test against a newly seeded demo. Verify authenticated ownership and replay before expanding to other calls.
