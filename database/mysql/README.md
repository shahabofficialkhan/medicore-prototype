# SWCare academic MySQL database

SQLite remains the default local demo. Explicit MySQL mode now supports authenticated patient sign-in, live doctor/hospital discovery, availability search and transactional patient booking through restricted server-side procedures. This directory is the isolated fictional MySQL implementation of the [frozen logical schema](../../docs/dbms/03-logical/SWCare_Relational_Schema.md); the web application never connects directly from the browser, and MySQL mode never falls back to SQLite. Staff authentication and doctor, reception, and hospital dashboards are not yet integrated. Start with the [relation sheets](relations.md), [column map](mapping.csv), [candidate keys](../../docs/dbms/04-dependencies/02_Key_Closures.csv) and [recorded run](evidence.txt).

[QA lab and permission contract](qa/README.md) · [University submission](../../docs/reviews/SWCare-University-Submission.md) · [Workbench walkthrough](../../docs/reviews/SWCare-Workbench-Demo.md)

## Run on a Mac

Use an installed MySQL server and matching command-line utilities, Python 3.10+ and Node 24.22 with crypto.argon2Sync. From this directory run the following in a terminal.

```sh
./sandbox.sh init
# Copy the printed directory into DIR in this shell.
DIR=/tmp/swcare.REPLACE
node credential.mjs
python3 verify.py "$DIR" --recovery
```

Use a newly initialized sandbox exclusively for this test. The script initializes an empty datadir in an owner-only temporary directory with networking and X Protocol disabled. Local socket root has no password. Anyone running as that OS user has full control. Never expose this instance, use real records, reuse a system server or share the directory. The harness checks the socket server's datadir and networking before creating a unique test schema. It never drops a schema. Recovery restarts the entire sandbox and imports an in-memory fictional dump into a second fresh schema. Omit `--recovery` to skip restart and restore. Test fixtures change during verification.

For a separate pristine demo, run this in the same directory and shell.

```sh
(
  set -e
  db=swcare_demo_$(uuidgen | tr -d '-' | tr 'A-Z' 'a-z')
  echo "$db"
  mysql_local() {
    mysql --no-defaults --no-login-paths --protocol=SOCKET --socket="$DIR/mysql.sock" -uroot --default-character-set=utf8mb4 "$@"
  }
  mysql_local -e "CREATE DATABASE $db CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin"
  for script in 0[1-7]_*.sql; do mysql_local "$db" < "$script"; done
)
```

Stop with `./sandbox.sh stop "$DIR"` and resume with `./sandbox.sh start "$DIR"`. Temporary storage may disappear after reboot. Regenerate fixtures if the clinic date has passed.

## MySQL Workbench

1. Use Local Socket/Pipe with the sandbox's mysql.sock and local root, leaving password storage off. Check `SELECT VERSION(),@@datadir,@@skip_networking,@@sql_mode,@@innodb_page_size`. Require the new isolated directory, networking disabled, strict mode, 16 KiB pages and InnoDB. The recorded run used the CLI. GUI and other server versions require their own rehearsal.
2. In a new tab run `SELECT CONCAT('swcare_demo_',REPLACE(UUID(),'-',''))`. Substitute that fresh name in `CREATE DATABASE fresh_name CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin`. Select it as default in Schemas, run `SELECT DATABASE()` in each tab and enable stop on error. Leave autocommit on.
3. Open each file as an SQL script and execute the entire file including DELIMITER directives in order. Run [01](01_schema.sql) for tables and restrictive FKs, [02](02_integrity.sql) for triggers and availability, [03](03_scheduling.sql) for bookings and money, [04](04_care.sql) for inpatient and clinical workflows, [05](05_seed.sql) for fictional data, [06](06_reports.sql) for reporting and [07](07_queries.sql) for the walkthrough. No global FK switch is needed. On failure inspect the first error and restart in a fresh schema because DDL commits and seed calls own transactions.
4. Expect one completed service, PKR 1500 quoted and PKR 500 received on 12 May 2025. B01 has three free beds and two occupied. STAY1 has three movements. The independent clinic has four open slots. For a negative demonstration run the transfer below alone, expect C34, then inspect history. Both original open intervals must remain.
```sql
CALL transfer_patient('R01','STAY2','TRY','W1','04','D01','2025-05-16 00:00:00');
SELECT * FROM OCCUPANCY ORDER BY MOVEMENT_CODE;
```

## Decision record

D1–D3 are approved. Remaining details use the [sprint defaults](../../docs/reviews/SWCare-Final-Implementation-Sprint.md) for the course demo.

- **D1** targets MySQL 9.7 LTS with 8.4 fallback. Tested locally on 26.7.0 only, InnoDB DYNAMIC, strict mode, 16 KiB pages, lower_case_table_names=2. Successful creation verified index capacity on that server. All 71 FK groups use explicit ALTER TABLE with immediate restrictive defaults. F65 spans two columns. PK, eight declared alternate keys and two temporal keys total 53. Seven ux_ indexes handle conditional or nullable uniqueness separately. No application-visible helper attributes.
- **D2** retains 107 VARCHAR(64) identifiers. All text uses utf8mb4_0900_bin for exact comparison including keyed labels. Preserve scopes, leading zeros, whitespace and case.
- **D3** retains case-sensitive VARCHAR(320) login. Reject empty or surrounding whitespace. Never trim, normalize, lowercase or assume email. The 320-character four-byte test occupies 1,280 bytes. [Synthetic credential test](credential.mjs) uses Argon2id v19, 19,456 KiB, two passes, one lane, random 16-byte salt and 32-byte tag. The fixed PHC format takes 97 bytes of VARBINARY(512). Never log proofs. Existing SQLite scrypt salt and hex verifiers remain untouched. Fictional MySQL demo accounts are created only through the approved local provisioner and its execute-only role; public self-registration remains disabled. No password conversion or migration ran.
- **H6** uses two DECIMAL(19,2) fields, PKR and text input with up to 17 integer and two fractional digits. Reject extra precision before casting. NULL quote implies NULL currency and unknown balance. Zero differs from unknown. Positive partial receipts serialize on the appointment. No refunds, failed charges, credit, settlement or payroll.
- **H7** uses UTC DATETIME(6), exact positive integer microseconds for slot duration and whole UTC seconds for bed events. All intervals are half-open. Compute each local midnight with Asia/Karachi rules, Monday weeks and calendar months. The fixture query uses +05 only for the illustrated modern dates. Services use scheduled start, first patients use actual completion per doctor and receipts use receipt time. An accepted cancellation and decision share one transaction.
- Clinical corrections use MEDIUMTEXT with a 2 MiB UTF-8 snapshot guard. Consultations may persist privately before completion. Prescription drafts stay in the UI. Session drafts have no slots. Publication creates all full slots in a transaction, leaving a shorter remainder unused. Blocks hide overlapping slots without cancelling prior bookings. Future demo sessions default to tomorrow UTC. For repeatable dates set `@demo_day` to a future date on the seed connection. Generated event times use the server clock.
