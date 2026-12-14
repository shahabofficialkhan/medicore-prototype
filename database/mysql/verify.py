"""Destructive scenarios are confined to a new schema on our private test daemon."""
import csv
import hashlib
import re
import subprocess
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(sys.argv[1]).resolve()
if not re.fullmatch(r'swcare\.[a-zA-Z0-9]+', root.name) or root.parent != Path('/tmp').resolve() or root.stat().st_mode & 0o077:
    raise ValueError("Expected private sandbox directory")
args = ['--no-defaults', '--no-login-paths', '-uroot', '--protocol=SOCKET',
        '--socket=' + str(root / 'mysql.sock'), '--default-character-set=utf8mb4']
client = ['mysql', *args, '-BN']
db = 'swcare_test_' + uuid.uuid4().hex


def execute(sql, schema=db):
    return subprocess.run(client + ([schema] if schema else []), input=sql, text=True,
                          capture_output=True, timeout=40)


def query(sql, schema=db):
    result = execute(sql, schema)
    if result.returncode:
        raise RuntimeError(result.stderr[-400:])
    return result.stdout.rstrip('\n')


def equal(actual, expected):
    if actual != expected:
        raise AssertionError((str(actual)[:300], str(expected)[:300]))


def check(name, sql, expected):
    equal(query(sql), expected)
    print("PASS", name)


def reject(name, sql, error):
    result = execute(sql)
    if not result.returncode or error not in result.stderr:
        raise AssertionError((name, result.stderr[-300:]))
    print("PASS", name, "rejected", error)


def create(schema):
    query('CREATE DATABASE ' + schema + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin', None)


def verify_server():
    skip, path = query('SELECT @@skip_networking,@@datadir', None).split('\t')
    equal((skip, Path(path).resolve()), ('1', root / 'data'))


verify_server()
create(db)
print(query("SELECT VERSION(),@@innodb_page_size,@@lower_case_table_names,@@sql_mode"))
for number in range(1, 8):
    script, = Path('.').glob(f'{number:02}_*.sql')
    query(script.read_text())
    print("PASS", script)

docs = Path('../../docs/dbms')
mapping = list(csv.reader(Path('mapping.csv').read_text().splitlines()))[1:]
logical = (docs / '03-logical/SWCare_Relational_Schema.md').read_text()
signature = [(table, line.strip().split()[0].rstrip(','), 'Yes' if '?' in line else 'No')
             for table, body in re.findall(r'```text\n(\w+)\(\n(.*?)\n\)', logical, re.S)
             for line in body.splitlines()]
equal([(r[1], r[2], r[4]) for r in mapping], signature)
equal((len(mapping), sum(r[4] == 'Yes' for r in mapping), sum(r[5] == 'Identifier' for r in mapping)), (249, 46, 107))
types = {'BOOLEAN': 'TINYINT(1)', 'DATETIME(0)': 'DATETIME'}
columns = query("""SELECT UPPER(c.TABLE_NAME),c.COLUMN_NAME,UPPER(c.COLUMN_TYPE),
 c.IS_NULLABLE,COALESCE(c.COLLATION_NAME,'-') FROM information_schema.columns c
 JOIN information_schema.tables t USING(TABLE_SCHEMA,TABLE_NAME)
 WHERE c.TABLE_SCHEMA=DATABASE() AND t.TABLE_TYPE='BASE TABLE'""")
expected = [(r[1], r[2], types.get(r[3], r[3]), r[4].upper(), r[6] or '-') for r in mapping]
equal(sorted(columns.splitlines()), sorted('\t'.join(row) for row in expected))
print('PASS 249 ordered logical attributes, 203 required, 46 nullable, exact types and collations')
keys = list(csv.reader((docs / '04-dependencies/02_Key_Closures.csv').read_text().splitlines()))[1:]
actual = query("""SELECT UPPER(TABLE_NAME),IF(INDEX_NAME='PRIMARY','PK','AK'),
 GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX SEPARATOR ', ')
 FROM information_schema.statistics WHERE TABLE_SCHEMA=DATABASE() AND NON_UNIQUE=0
 AND (INDEX_NAME='PRIMARY' OR LEFT(INDEX_NAME,3)='ak_') GROUP BY TABLE_NAME,INDEX_NAME""")
equal(len(keys), 53)
equal(sorted(actual.splitlines()), sorted('\t'.join(r[1:4]) for r in keys))
fks = query("""SELECT UPPER(TABLE_NAME),COLUMN_NAME,CONCAT(CONSTRAINT_NAME,' ',
 UPPER(REFERENCED_TABLE_NAME),'.',REFERENCED_COLUMN_NAME)
 FROM information_schema.key_column_usage WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL""")
equal(sorted(fks.splitlines()), sorted('\t'.join((r[1], r[2], r[8])) for r in mapping if r[8]))
check("53 keys and 72 FK components in 71 groups", "SELECT COUNT(*) FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE()", "71")
check("43 dynamic InnoDB tables", "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE() AND ENGINE='InnoDB' AND ROW_FORMAT='Dynamic'", "43")
tables = [r[1] for r in keys if r[2] == 'PK']
counts = lambda schema: query(' UNION ALL '.join('SELECT COUNT(*) FROM `'+t+'`' for t in tables), schema)
print('Seed rows by T01-T43', *counts(db).split())
check("C32 C38 separate daily quotes / first completion / receipts",
      "CALL doctor_summary('D01','2025-05-11 19:00','2025-05-12 19:00')", "1\t1\t0\t1500.00\n1\n1\t500.00")

equal(len(counts(db).split()), 43)
equal(min(map(int, counts(db).split())), 1)
reject("C01 PK", "INSERT INTO PERSON SELECT * FROM PERSON LIMIT 1", "1062")
reject("C02 FK", "INSERT INTO BED VALUES('none','04')", "1452")
reject("C02 referenced parent", "DELETE FROM WARD WHERE WARD_CODE='W2'", "1451")
reject("C03 login collision", "UPDATE ACCOUNT SET LOGIN='Sana.demo' WHERE ACCOUNT_CODE='AC2'", "1062")
reject("D3 edge space", "UPDATE ACCOUNT SET LOGIN=' a' WHERE ACCOUNT_CODE='AC2'", "3819")
reject("C05 missing", "INSERT INTO SPECIALTY VALUES('Z',NULL)", "1048")
reject("C09 dates", "UPDATE `GRANT` SET ENDS_AT=VALID_FROM", "3819")
reject("C11 duty", "INSERT INTO STAFF_DUTY VALUES('X','RECEPTIONIST','2024-01-01',NULL,'H01','R01','none')", "C11")
for reviewer, code in [('R01','C12'), ('A01','C13')]:
    reject(code, "INSERT INTO AFFILIATION VALUES('X','PERMANENT','2025-01-05','APPROVED','2025-02-01',NULL,'D01','H01','"+reviewer+"')", code)
reject("C14 placement", "INSERT INTO PLACEMENT VALUES('L','2020-01-01',NULL,'AF1','U1')", "C14")
reject("C15 XOR", "UPDATE SESSION SET PRACTICE_CODE=NULL WHERE SESSION_CODE='DRAFT'", "3819")
reject("C16 mismatch", "CALL publish_session('DRAFT','D01','BAD')", "C16")
reject("C17 zero length", "UPDATE SESSION SET SLOT_DURATION=0 WHERE SESSION_CODE='DRAFT'", "3819")
check("C06 draft / blocked", "SELECT COUNT(*) FROM v_open_slot WHERE SESSION_CODE='DRAFT' OR SLOT_CODE='MAIN-6'", "0")
query("""INSERT INTO SESSION VALUES('MICRO','2099-01-01 23:59:59.999999','2099-01-02 00:00:00.000003','ONLINE',2,'D02','PR2',NULL);
CALL publish_session('MICRO','D02','US')""")
check("C18 exact midnight", "SELECT SUM(TIMESTAMPDIFF(MICROSECOND,STARTS_AT,ENDS_AT)) FROM SLOT WHERE SESSION_CODE='MICRO'", "4")
reject("C18 rounding", "INSERT INTO SLOT VALUES('X','2099-01-02','2099-01-02 00:00:00.000001','MICRO')", "C18")
reject("C18 overlap", "CALL publish_session('MICRO','D02','AGAIN')", "C18")
reject("C07 no grant", "CALL book_slot('X','MAIN-1','P02','P03',NULL)", "C07")
reject("C10 no account", "CALL book_slot('X','MAIN-1','P03','P03',NULL)", "C10")
reject("C19 blocked", "CALL book_slot('X','MAIN-6','P01','P01',NULL)", "SLOT_UNAVAILABLE")
reject("H6 precision", "CALL book_slot('X','MAIN-1','P01','P01','1.009')", "Expected unsigned")
book = "CALL book_slot('NEW','MAIN-1','P01','P03','0')"
equal(query(book), query(book))
check("C07 C08 book only / replay", "SELECT CAN_BOOK,CAN_READ,CAN_MANAGE FROM `GRANT`", "1\t0\t0")
reject("C25 future", "CALL check_in('NEW','R01')", "C25")
reject("C08 booking does not grant management", "CALL request_change('MOVE','NEW','P01','MOVE','test','MAIN-2')", "C08")
reject("C08 booking does not grant reading", "CALL released_visits('P01','P03')", "C08")
check("C37 private visit hidden", "CALL released_visits('P01','P01')", "")
query("UPDATE `GRANT` SET CAN_MANAGE=1 WHERE GRANT_CODE='G01'")
query("CALL request_change('MOVE','NEW','P01','MOVE','test','MAIN-2')")
# A dependent without a login cannot respond. Exercise adult decisions independently.
reject("C10 dependent", "CALL resolve_change('MOVE','P03',1,'MAIN-2','Y')", "C10")
query("""CALL book_slot('OLD','MAIN-3','P01','P01',NULL);
CALL request_change('CH','OLD','P01','MOVE','test','MAIN-2')""")
reject("C22 reused reference", "CALL resolve_change('CH','P01',1,'MAIN-2','OLD')", "C22")
reject("C41 not offered", "CALL resolve_change('CH','P01',1,'MAIN-4','Y')", "C41")
query("CALL resolve_change('CH','P01',1,'MAIN-2','Y')")
reject("C23 repeat", "CALL resolve_change('CH','P01',1,'MAIN-2','Z')", "Invalid change state")
check("C21 C24 C41 accepted", """SELECT a.PATIENT_CODE,b.PATIENT_CODE,a.OUTCOME,
 c.RESPONDED_AT=o.ACCEPTED_AT FROM `CHANGE` c JOIN CHANGE_SLOT o USING(REQUEST_CODE)
 JOIN APPOINTMENT a ON c.ORIGINAL_REFERENCE=a.BOOKING_REFERENCE
 JOIN APPOINTMENT b ON c.REPLACEMENT_REFERENCE=b.BOOKING_REFERENCE WHERE c.REQUEST_CODE='CH'""",
 "P01\tP01\tREPLACED\t1")
query("CALL request_change('FAIL','Y','P01','MOVE','test','MAIN-1')")
reject("C20 lost offer", "CALL resolve_change('FAIL','P01',1,'MAIN-1','Z')", "SLOT_UNAVAILABLE")
check("C23 rollback", """SELECT DECISION,ACCEPTED_AT,OUTCOME FROM `CHANGE` JOIN CHANGE_SLOT USING(REQUEST_CODE)
 JOIN APPOINTMENT ON BOOKING_REFERENCE=ORIGINAL_REFERENCE WHERE REQUEST_CODE='FAIL'""", "PENDING\tNULL\tCONFIRMED")
query("""CALL request_change('CANCEL','Y','P01','CANCEL','test',NULL);
CALL resolve_change('CANCEL','P01',1,NULL,NULL);
CALL book_slot('REUSE','MAIN-2','P02','P02',NULL)""")
check("C19 historical reuse", "SELECT COUNT(*) FROM APPOINTMENT WHERE SLOT_CODE='MAIN-2'", "2")
reject("C31 zero receipt", "CALL record_receipt('ZERO','BK1','0','CASH')", "C31")
reject("C31 zero quote", "CALL record_receipt('X','NEW','1','CASH')", "C31")
query("CALL record_receipt('UNKNOWN','REUSE','12.30','CASH')")
reject("C26 no arrival", "CALL start_visit('V2','BK2','D01','example')", "C26")
query("CALL check_in('BK2','R01')")
check("C25 waiting", "SELECT COUNT(*) FROM v_waiting", "1")
reject("C26 wrong doctor", "CALL start_visit('V2','BK2','D02','example')", "C26")
query("CALL start_visit('V2','BK2','D01','example')")
check("C38 started", "SELECT COUNT(*) FROM v_waiting", "0")
reject("C27 chronology", "UPDATE CONSULTATION SET COMPLETED_AT='2020-01-01' WHERE VISIT_CODE='V2'", "3819")
query("CALL complete_visit('V2','D01','example')")
check("C28 private OPD / unchanged admissions", "SELECT RELEASE_STATE,OUTCOME,(SELECT COUNT(*) FROM ADMISSION) FROM CONSULTATION JOIN APPOINTMENT USING(BOOKING_REFERENCE) WHERE VISIT_CODE='V2'", "PRIVATE\tCOMPLETED\t3")
reject("C06 empty RX", "CALL issue_rx('BAD','V1','D01',JSON_ARRAY())", "C06")
reject("C29 child rollback", "CALL amend_visit('BAD','V1','D01','edit','new','missing','new')", "C29 finding")
check("C29 previous retained", "SELECT PLAN,(SELECT COUNT(*) FROM CONSULTATION_AMENDMENT) FROM CONSULTATION WHERE VISIT_CODE='V1'", "Revised demo plan\t1")
reject("C29 append only", "DELETE FROM CONSULTATION_AMENDMENT", "history")
reject("C30 second current", "INSERT INTO REPORT VALUES('L2',2,1,'Example','test',NOW(),NOW(),NOW(),'O1')", "1062")
reject("C40 repeated version", "INSERT INTO REPORT VALUES('L2',1,0,'Example','test',NOW(),NULL,NULL,'O1')", "1062")


reject("C30 preserve result", "UPDATE REPORT SET RESULT='changed'", "C30 preserve")
check("C37 proof absent from views", "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND COLUMN_NAME='CREDENTIAL_PROOF'", "1")
history = "SELECT * FROM OCCUPANCY ORDER BY MOVEMENT_CODE"
before = query(history)
move = "CALL transfer_patient('R01','STAY2','X','{}','{}','D01','2025-05-16 00:00:00{}')"
reject("C33 branch", move.format('W2','04',''), "C33")
reject("C34 fraction", move.format('W1','08','.1'), "C34")
reject("C35 same bed", move.format('ICU1','02',''), "C35")
reject("C36 occupied", move.format('W1','04',''), "C34 occupancy overlap")
equal(query(history), before)
print("PASS C36 all occupancy rows identical after rejected transfers")
reject("C10 wrong duty", "CALL admit_patient('R01','S','P01','B02','X','W2','04','D01','2025-05-16 00:00:00')", "C10 duty")
reject("C34 historical", "CALL admit_patient('R01','S','P01','B01','X','W1','07','D01','2025-05-13 07:00:00')", "C34 occupancy")
check("C36 admission rollback", "SELECT COUNT(*) FROM ADMISSION", "3")


def race(name, lock, statements, failure):
    # Gate two independent sessions behind a third, then observe actual InnoDB waits.
    with subprocess.Popen(client + ['--unbuffered', db], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, text=True) as gate, ThreadPoolExecutor(2) as pool:
        gate.stdin.write("BEGIN; SELECT 1 FROM " + lock + " FOR UPDATE;\n")
        gate.stdin.flush()
        equal(gate.stdout.readline(), '1\n')
        try:
            pending = [pool.submit(execute, s) for s in statements]
            for _ in range(80):
                if int(query("""SELECT COUNT(DISTINCT w.REQUESTING_THREAD_ID)
                    FROM performance_schema.data_lock_waits w JOIN performance_schema.data_locks l
                    ON w.BLOCKING_ENGINE_LOCK_ID=l.ENGINE_LOCK_ID WHERE l.OBJECT_SCHEMA=DATABASE()""")) >= 2:
                    break
            else:
                raise RuntimeError("did not observe two waiters")
        finally:
            gate.stdin.write("COMMIT;\n")
            gate.stdin.close()
            equal(gate.wait(timeout=10), 0)
        results = [p.result() for p in pending]
    losers = [r for r in results if r.returncode]
    equal(len(losers), int(bool(failure)))
    if failure and failure not in losers[0].stderr:
        raise AssertionError(losers[0].stderr[-300:])
    print("PASS two waiters", name, "one rejected " + failure if failure else "both committed")


race("C19 C20", "DOCTOR WHERE PERSON_CODE='D01'",
     [f"CALL book_slot('R{p}','MAIN-4','{p}','{p}',NULL)" for p in ('P01','P02')], 'SLOT_UNAVAILABLE')
check("one live claim", "SELECT COUNT(*) FROM APPOINTMENT WHERE SLOT_CODE='MAIN-4' AND OUTCOME='CONFIRMED'", "1")
race("C31", "APPOINTMENT WHERE BOOKING_REFERENCE='BK1'",
     [f"CALL record_receipt('RC{i}','BK1','200','CASH')" for i in (3,4)], "C31")
check("serialized receipts", "SELECT SUM(AMOUNT) FROM PAYMENT WHERE BOOKING_REFERENCE='BK1'", "1450.00")
race("C36", "BED WHERE WARD_CODE='W1' AND BED_NUMBER='07'",
     [f"CALL transfer_patient('R01','STAY{i}','T{i}','W1','07','D01','2025-05-16 00:00:00')" for i in (2,3)], "C34")
check("one destination, loser in old bed", """SELECT COUNT(*),SUM(BED_NUMBER='07'),SUM(MOVEMENT_CODE IN ('MV4','MV5'))
 FROM OCCUPANCY WHERE EXITED_AT IS NULL""", "2\t1\t1")
query("CALL discharge_patient('R01','STAY2','D01','2025-05-17 00:00:00')")
check("C35 discharged", "SELECT COUNT(*) FROM OCCUPANCY WHERE STAY_REFERENCE='STAY2' AND EXITED_AT IS NULL", "0")
race("C29", "CONSULTATION WHERE VISIT_CODE='V1'",
     [f"CALL amend_visit('A{i}','V1','D01','reason','plan{i}',NULL,NULL)" for i in (1,2)], None)
check("serial snapshots", """SELECT COUNT(DISTINCT AMENDED_AT),COUNT(DISTINCT JSON_UNQUOTE(JSON_EXTRACT(PRIOR_VERSION,'$.plan')))
 FROM CONSULTATION_AMENDMENT WHERE VISIT_CODE='V1'""", "3\t3")
query("INSERT INTO DIAGNOSIS VALUES " + ','.join(
    f"('L{i}',REPEAT('x',65000),NOW(),'V1')" for i in range(34)))
reject("C29 >2 MiB", "CALL amend_visit('BIG','V1','D01','reason','x',NULL,NULL)", "unsafe snapshot")
check("no truncation", "SELECT COUNT(*) FROM CONSULTATION_AMENDMENT", "3")


query("""INSERT INTO SPECIALTY VALUES ('001','test'),('001 ','test'),('a','test'),('A','test');
INSERT INTO ACCOUNT VALUES ('length',REPEAT('🧪',320),X'00','STAFF','INACTIVE','A01')""")
check("D2 D3 exact IDs and full login index", "SELECT OCTET_LENGTH(LOGIN) FROM ACCOUNT WHERE ACCOUNT_CODE='length'", "1280")
reject("D3 blank login", "UPDATE ACCOUNT SET LOGIN='' WHERE ACCOUNT_CODE='length'", "3819")
reject("C24 final without actor", "UPDATE `CHANGE` SET DECISION='APPROVED' WHERE REQUEST_CODE='FAIL'", "3819")
reject("C04 repeated replacement", """INSERT INTO `CHANGE`(REQUEST_CODE,ACTION,REASON,REQUESTED_AT,DECISION,
 DECIDED_AT,RESPONSE,RESPONDED_AT,DECIDED_BY,REQUESTER_CODE,ORIGINAL_REFERENCE,REPLACEMENT_REFERENCE,RESPONDER_CODE)
 VALUES('DUP','MOVE','test',NOW(),'APPROVED',NOW(),'ACCEPTED',NOW(),'P01','P01','BK1','Y','P01')""", "ux_replacement")
query("CALL start_visit('ONLINE','BK4','D02','demo'); CALL complete_visit('ONLINE','D02','demo')")
check("C25 remote without checkin", "SELECT OUTCOME,ARRIVAL_TIME FROM APPOINTMENT WHERE BOOKING_REFERENCE='BK4'", "COMPLETED\tNULL")
query("UPDATE CONSULTATION SET RELEASE_STATE='RELEASED' WHERE VISIT_CODE='V2'")
equal(query("CALL released_visits('P02','P02')").split('\t')[0], 'V2')
reject("C37 cross patient", "CALL released_visits('P01','P02')", "C08")
query("UPDATE `GRANT` SET ENDS_AT='2025-01-01' WHERE GRANT_CODE='G01'")
reject("C07 expired", "CALL book_slot('EX','MAIN-5','P01','P03',NULL)", "C07")
query("CALL request_change('NO','REUSE','P02','CANCEL','demo',NULL); CALL resolve_change('NO','P02',0,NULL,NULL)")
check("C23 refusal", "SELECT OUTCOME FROM APPOINTMENT WHERE BOOKING_REFERENCE='REUSE'", "CONFIRMED")
query("CALL block_doctor('BL2','D01','2099-01-01','2099-01-02','demo')")
check("no duplicate live claims", """SELECT COUNT(*) FROM (SELECT SLOT_CODE FROM APPOINTMENT
 WHERE OUTCOME='CONFIRMED' GROUP BY SLOT_CODE HAVING COUNT(*)>1) conflicts""", "0")


# Simulate the appointment clock in this connection only. No server-wide clock change.
query("CALL book_slot('ENDTOEND','MAIN-5','P01','P01','75.00')")
query("""INSERT INTO SESSION SELECT 'OTHER',STARTS_AT,ENDS_AT,'ONLINE',SLOT_DURATION,
 DOCTOR_CODE,'PR1',NULL FROM SESSION WHERE SESSION_CODE='CAMPUS';
 INSERT INTO SLOT SELECT 'OVERLAP',STARTS_AT,ENDS_AT,'OTHER' FROM SLOT WHERE SLOT_CODE='MAIN-5'""")
reject("C19 distinct overlapping slot", "CALL book_slot('BAD','OVERLAP','P02','P02',NULL)", "SLOT_UNAVAILABLE")
check("book through branch arrival to private completion", """
 SET time_zone='+00:00';
 SET @clock=(SELECT UNIX_TIMESTAMP(STARTS_AT) FROM SLOT WHERE SLOT_CODE='MAIN-5');
 SET timestamp=@clock;
 CALL check_in('ENDTOEND','R01');
 CALL start_visit('ENDVISIT','ENDTOEND','D01','example');
 CALL complete_visit('ENDVISIT','D01','demo plan');
 SELECT a.PATIENT_CODE,a.OUTCOME,c.RELEASE_STATE,c.TREATING_DOCTOR_CODE
 FROM CONSULTATION c JOIN APPOINTMENT a USING(BOOKING_REFERENCE) WHERE VISIT_CODE='ENDVISIT'""",
 "P01\tCOMPLETED\tPRIVATE\tD01")
check("C32 C38 range end excluded", "CALL doctor_summary('D01','2025-05-11 19:00','2025-05-12 04:00')",
      "0\t0\t0\tNULL\n0\n0\tNULL")
reject("C06 blank line rolls back header", """CALL issue_rx('BAD','V1','D01',
 JSON_ARRAY(JSON_OBJECT('medicine','demo','dose',' ','frequency','demo','duration','demo')))""", "C06 blank")
check("no partial prescription", "SELECT COUNT(*) FROM PRESCRIPTION WHERE PRESCRIPTION_CODE='BAD'", "0")
check("all 31 checks enforced", """SELECT COUNT(*) FROM information_schema.table_constraints
 WHERE TABLE_SCHEMA=DATABASE() AND CONSTRAINT_TYPE='CHECK' AND ENFORCED='YES'""", "31")
check("7 conditional or nullable unique indexes", """SELECT COUNT(DISTINCT INDEX_NAME) FROM information_schema.statistics
 WHERE TABLE_SCHEMA=DATABASE() AND NON_UNIQUE=0 AND LEFT(INDEX_NAME,3)='ux_'""", "7")


# Competing decisions must preserve one terminal outcome and one notification.
query("CALL book_slot('RACE','PRIVATE-1','P01','P01',NULL); CALL request_change('DEC','RACE','P01','CANCEL','test',NULL)")
race("C23 one final response", "`CHANGE` WHERE REQUEST_CODE='DEC'",
     ["CALL resolve_change('DEC','P01',1,NULL,NULL)"] * 2, "Invalid change state")
check("one cancellation notice", "SELECT COUNT(*) FROM NOTICE WHERE BOOKING_REFERENCE='RACE' AND EVENT_KIND='CANCEL'", "1")
reject("C29 unrelated clinician", "CALL amend_note('X','V2','D02','reason','COMPLAINT','demo')", "C29 unavailable")
reject("C29 whitespace", "CALL amend_note('X','V2','D01',CHAR(9),'COMPLAINT','demo')", "C29 incomplete")
query("CALL amend_note('NOTE','V2','D01','reason','OBSERVATIONS','new finding')")
check("C29 amendment hides prior release", "CALL released_visits('P02','P02')", "")
check("C29 prior state", "SELECT JSON_UNQUOTE(JSON_EXTRACT(PRIOR_VERSION,'$.release')) FROM CONSULTATION_AMENDMENT WHERE AMENDMENT_CODE='NOTE'", "RELEASED")
reject("C06 tab only direction", """CALL issue_rx('BAD','V1','D01',
 JSON_ARRAY(JSON_OBJECT('medicine','demo','dose',CHAR(9),'frequency','demo','duration','demo')))""", "C06 blank")
query("UPDATE BRANCH SET STATE='INACTIVE' WHERE BRANCH_CODE='B01'")
check("deactivation hides slots", "SELECT COUNT(*) FROM v_open_slot WHERE BRANCH_CODE='B01'", "0")
check("retains history", "SELECT COUNT(*) FROM v_stay_history WHERE STAY_REFERENCE='STAY1'", "3")
query("UPDATE BRANCH SET STATE='ACTIVE' WHERE BRANCH_CODE='B01'")


def fingerprint(schema):
    digest = hashlib.sha256()
    for table in tables:
        rows = query(f'SELECT * FROM `{table}`', schema).splitlines()
        digest.update(repr((table, sorted(rows))).encode())
    return digest.digest()


if sys.argv[2:] == ['--recovery']:
    original = fingerprint(db)
    backup = subprocess.check_output(['mysqldump', *args, '--routines', '--triggers',
        '--no-tablespaces', '--single-transaction', '--skip-lock-tables', '--hex-blob',
        '--skip-add-drop-table', '--set-gtid-purged=OFF', db])
    for action in ('stop', 'start'):
        subprocess.run(['./sandbox.sh', action, sys.argv[1]], check=True, timeout=60)
    verify_server()
    equal(fingerprint(db), original)
    print("PASS C39 private server restart, all 43 tables")
    restored = 'swcare_restore_' + uuid.uuid4().hex
    create(restored)
    subprocess.run(client + [restored], input=backup, check=True)
    equal(counts(restored), counts(db))
    equal(fingerprint(restored), original)
    for kind in ('triggers','routines','views'):
        stat = f"SELECT COUNT(*) FROM information_schema.{kind} WHERE {'table' if kind == 'views' else kind[:-1]}_schema=DATABASE()"
        equal(query(stat, restored), query(stat))
        print('PASS restored', kind, query(stat))
    equal(query('SELECT SUM(OCCUPIED) FROM v_capacity', restored), "1")
    print('PASS C39 new-schema restore, identical 43 counts and content digest')
