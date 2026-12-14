# SWCare · Workbench demonstration and viva

## Before class

Use fictional records only. The commands were rehearsed with the MySQL 26.7.0 CLI. Verify GUI connectivity on the presentation machine in advance.

1. From database/mysql run `./sandbox.sh init` and keep the printed path. In Workbench create a Local Socket/Pipe connection to its mysql.sock. The disposable instance uses local root without password storage. Never use the system server.
2. Run `SELECT VERSION(), @@datadir, @@skip_networking, @@sql_mode`. Verify the printed sandbox data directory, networking disabled and strict mode. Generate a fresh name using `SELECT CONCAT('class', REPLACE(UUID(),'-',''))`. Replace NEWNAME below with the returned name. Never use an existing schema.
```sql
CREATE DATABASE NEWNAME CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
USE NEWNAME;
SET time_zone='+00:00';
SELECT DATABASE();
```
3. Set the new schema as default and verify it in every tab. Use autocommit and stop on errors. Run the complete numbered scripts in this order, retaining DELIMITER directives. On a failure use a fresh schema after correcting the first error. Do not replay setup against partial data.

| Order | File | Expected result |
|---|---|---|
| 1 | [01_schema.sql](../../database/mysql/01_schema.sql) | 43 tables with keys and checks |
| 2 | [02_integrity.sql](../../database/mysql/02_integrity.sql) | Eligibility, open slots and triggers |
| 3 | [03_scheduling.sql](../../database/mysql/03_scheduling.sql) | Actor checks, preferences, scheduling and receipts |
| 4 | [04_care.sql](../../database/mysql/04_care.sql) | Stay and clinical operations |
| 5 | [05_seed.sql](../../database/mysql/05_seed.sql) | Fictional rows in every table |
| 6 | [06_reports.sql](../../database/mysql/06_reports.sql) | Seven views and 28 procedures cumulatively |
| 7 | [07_queries.sql](../../database/mysql/07_queries.sql) | Baseline results and an index plan |
| 8 | [qa/showcase.sql](../../database/mysql/qa/showcase.sql) | Execute selected statements in the sequence below, once only |

The show uses an isolated course owner. For restricted users and disaster recovery use the separate [QA lab](../../database/mysql/qa/README.md). Do not run role templates or stress fixtures in the presentation database.

## Twelve-minute walkthrough

| Time | Presenter action | What the audience should see |
|---|---|---|
| 0–2 min | Open the [EERD](../dbms/02-conceptual/SWCare_Enhanced_EERD.png) and [schema](../dbms/03-logical/SWCare_Relational_Schema.md). Run the first three showcase queries. | Explain booker versus patient. Show 43 base tables, seven views and nine initial open slots when freshly seeded. |
| 2–4 min | Run both identical UNI-1 calls and count live claims. | One durable reservation for P03 booked by P01. Both calls return the same reference and confirmation instant. |
| 4–6 min | Use historical BK2 for reception, waiting, consultation and completion. Run the amendment. | BK2 appears in waiting before the visit starts. OPD completion stays private, admission count remains three and the correction has a valid prior snapshot. |
| 6–8 min | Execute doctor_summary and compare with step 7 of setup. | Two services now fall on the historical scheduled date, one quote is unknown, known quotes total PKR 1,500 and actual receipts that day total PKR 500. One first completion falls that day because BK2 completed during the demonstration. |
| 8–10 min | Run branch_stays. At the pause execute the negative case below in a separate tab. Then continue with the free bed and discharge. | STAY1 has three intervals. The occupied destination fails. The valid transfer retains STAY2. Final B01 capacity shows two ICU and two general beds free. |
| 10–12 min | Show [contention tests](../../database/mysql/evidence.txt), [role checks](../../database/mysql/qa/access-results.txt) and [plans](../../database/mysql/qa/iterators.txt). | Explain one winner, rollback, the role boundary and the timing of restored grants. Close with the version and integration limitations. |

### Intentional failure at the pause

Run the SELECT, then the CALL alone. After the expected C34 error rerun the SELECT manually. MV4 and MV5 must still be open and the rejected movement must be absent. Continue the showcase from the valid transfer only.

```sql
SELECT MOVEMENT_CODE,STAY_REFERENCE,WARD_CODE,BED_NUMBER,EXITED_AT
FROM OCCUPANCY WHERE STAY_REFERENCE IN ('STAY2','STAY3') ORDER BY MOVEMENT_CODE;
CALL transfer_patient('R01','STAY2','REJECTED','W1','04','D01','2025-05-16 09:00:00');
```

Stop only your classroom instance with `./sandbox.sh stop "$DIR"` using its printed directory. Prepare a new schema for the next rehearsal.

## Viva questions and answers

1. **Why can the booker differ from the patient?** A parent can reserve a child's slot. The patient's history belongs to the recipient of care. The actor and current rights remain independently identifiable.
2. **Why keep hospital registration separate?** A local reference is unique within a hospital. Global identity can exist before any hospital registers the patient.
3. **Why separate affiliations from placements?** A hospital approves a professional relationship. A placement assigns a unit and period within that relationship.
4. **Why are there 53 candidate keys?** There are 43 chosen primary keys, eight other declared keys and two temporal occupancy keys. The slot end key follows from the exact duration rule.
5. **What does BCNF guarantee here?** Under the approved dependencies, every nontrivial determinant is a superkey. Temporal overlaps and permissions still require other mechanisms.
6. **Why not make SLOT_CODE globally unique on APPOINTMENT?** Cancelled reservations must remain retrievable. A conditional unique index enforces one confirmed claim while allowing history.
7. **Why lock a doctor when booking?** A slot lock alone cannot protect a second overlapping slot at another location for that doctor.
8. **Why use half-open intervals?** A move can close one occupancy and start the next at the same second without creating a gap or double occupancy.
9. **Why does a rejected transfer keep the old bed?** The close and new interval are inside one transaction. The error handler rolls back both operations.
10. **Why retain a NULL quote?** An unknown price is different from free care. Report unknowns separately and aggregate actual receipts by their own timestamps.
11. **Why rank before filtering new patients?** Filtering history first would misclassify returning patients. The optimized query groups prior completions through the exclusive upper bound and checks the first completion against the lower bound.
12. **Why preserve a previous clinical version?** An attributed correction should retain affected prior content and child identities. A corrected note becomes private pending a separate authorized release.
13. **Why is a procedure grant insufficient for security?** The database sees the calling service account. The service still has to authenticate the actual person and bind the correct actor, branch and subject.
14. **Why keep an apparently redundant index?** A nullable expression can enforce one open occupancy while a temporal key protects the full history. Similar prefixes do not prove semantic equivalence.
15. **What was actually restored?** Fictional table contents and stored objects. A second server independently reproduced the booking references, patient and stay totals, occupied beds and scoped stay report.
16. **Is the application running on MySQL 9.7?** The reviewed UI still uses SQLite. SQL runtime tests used 26.7.0. The 9.7 review is static.
