"""Run only in a newly initialized disposable sandbox. No grants to existing users."""
from pathlib import Path
import hashlib
import os
import re
import secrets
import subprocess
import sys
import tempfile
import uuid

qa = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
if (root.parent != Path('/tmp').resolve() or not re.fullmatch(r'swcare\.[A-Za-z0-9]+', root.name)
        or root.stat().st_uid != os.getuid() or root.stat().st_mode & 0o077):
    raise ValueError('Expected a private sandbox')
opts = ['--no-login-paths', '--protocol=SOCKET', '--socket=' + str(root / 'mysql.sock'),
        '--default-character-set=utf8mb4', '-BNr']
owner = ['mysql', '--no-defaults', *opts, '-uroot']
db = 'qa' + uuid.uuid4().hex
prefix = db[:12]


def run(sql, client=owner, schema=db, failure=None):
    result = subprocess.run(client + ([schema] if schema else []), input=sql, capture_output=True,
                            text=True, timeout=30)
    if failure:
        if not result.returncode or failure not in result.stderr:
            raise RuntimeError('Did not observe expected error ' + failure)
    elif result.returncode:
        # Do not echo account management statements, connection options or proofs.
        raise RuntimeError(result.stderr.split(':', 1)[0])
    return result.stdout.strip()


def expect(label, actual, expected):
    if actual != expected:
        raise AssertionError(label)
    print('PASS', label)


skip, datadir = run('SELECT @@skip_networking,@@datadir', schema=None).split('\t')
expect('dedicated socket and datadir', (skip, Path(datadir).resolve()), ('1', root / 'data'))
run('CREATE DATABASE ' + db + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin', schema=None)
for i in range(1, 7):
    script, = qa.parent.glob(f'{i:02}_*.sql')
    source = script.read_text()
    if i == 2:
        run((qa / 'owner.sql').read_text().replace('SCHEMA_TOKEN', db).replace('PREFIX_TOKEN', prefix))
    if i in (2, 3, 4, 6):
        source = source.replace('CREATE ', f"CREATE DEFINER='{prefix}_owner'@'%' ")
    run(source)
app_support = (qa / 'application_support.sql').read_text()
app_support = app_support.replace('SCHEMA_TOKEN', db).replace('PREFIX_TOKEN', prefix)
app_support = app_support.replace(
    'CREATE PROCEDURE ',
    f"CREATE DEFINER='{prefix}_owner'@'%' PROCEDURE ",
)
run(app_support)
run((qa / 'roles.sql').read_text().replace('SCHEMA_TOKEN', db).replace('PREFIX_TOKEN', prefix))
run("CALL publish_session('DRAFT','D02','ONLINE')")
expect('locked role accounts', run(f"SELECT COUNT(*) FROM mysql.user WHERE LEFT(User,12)='{prefix}' AND account_locked='Y'"), '7')
expect('locked definer core procedures', run(f"""SELECT COUNT(*) FROM information_schema.routines
 WHERE routine_schema=DATABASE() AND routine_name NOT LIKE 'app_patient_%'
   AND security_type='DEFINER' AND definer='{prefix}_owner@%'"""), '28')
expect('locked definer application procedures', run(f"""SELECT COUNT(*) FROM information_schema.routines
 WHERE routine_schema=DATABASE() AND routine_name LIKE 'app_patient_%'
   AND security_type='DEFINER' AND definer='{prefix}_owner@%'"""), '9')
expect('logical business relation inventory unchanged', run("""SELECT COUNT(*) FROM information_schema.tables
 WHERE table_schema=DATABASE() AND table_type='BASE TABLE' AND table_name<>'APP_PATIENT_SESSION'"""), '43')

for obj, total in [('trigger', '26'), ('view', '7')]:
    scope = 'table' if obj == 'view' else obj
    expect('locked definer ' + obj, run(f"SELECT COUNT(*) FROM information_schema.{obj}s WHERE {scope}_schema=DATABASE() AND definer='{prefix}_owner@%'"), total)

actions = {
    'patient': ("CALL book_slot('QA-BK','MAIN-1','P01','P01','19.99')", "CALL check_in('BK2','R01')"),
    'desk': ("CALL check_in('BK2','R01')", "CALL doctor_summary('D01','2025-01-01','2026-01-01')"),
    'doctor': ("CALL start_visit('QA-V','BK2','D01','QA visit')", "CALL released_visits('P01','P01')"),
    'admin': ("CALL add_hospital_preference('A01','H01','QA3','Demo notices')", "CALL check_in('BK3','R01')"),
}
for role, (success, forbidden) in actions.items():
    user = prefix + role
    principal = "'" + user + "'@'localhost'"
    password = secrets.token_hex(32) + 'Aa1!'
    run(f"CREATE USER {principal} IDENTIFIED BY '{password}'")
    try:
        run(f"GRANT '{prefix}_{role}' TO {principal}; SET DEFAULT ROLE '{prefix}_{role}' TO {principal}")
        with tempfile.NamedTemporaryFile(mode='w', dir=root) as f:
            f.write('[client]\npassword=' + password + '\n')
            f.flush()
            client = ['mysql', '--defaults-file=' + f.name, *opts, '-u' + user]
            run(success, client)
            if role == 'patient':
                login = run("CALL app_patient_lookup_login('Sana.demo')", client)
                expect('exact active patient login lookup', login.splitlines()[0].split('\t')[0], 'AC1')
                expect('login lookup preserves case', run("CALL app_patient_lookup_login('SANA.DEMO')", client), '')
                token_hash = hashlib.sha256(bytes.fromhex(secrets.token_hex(32))).hexdigest()
                session_call = f"UNHEX('{token_hash}')"
                opened = run(f"CALL app_patient_open_session('AC1',{session_call})", client)
                expect('patient session opened', opened.splitlines()[0].split('\t')[0], 'P01')
                expect('patient session resolves', run(f"CALL app_patient_get_session({session_call})", client).splitlines()[0].split('\t')[0], 'P01')
                run("CALL app_patient_bookings('P01','P01')", client)
                run("CALL app_patient_bookings('P01','P02')", client, failure='C07 C08')
                run("CALL app_patient_open_slots('Lahore',NULL,NULL,NULL,NULL,'IN_PERSON',NULL)", client)
                doctors = run("CALL app_patient_doctor_directory(NULL,'Lahore','Saad','General','IN_PERSON')", client)
                expect('doctor directory uses future eligible records', ('D01' in doctors and 'General medicine' in doctors), True)
                expect('doctor directory excludes contacts and qualifications',
                       not any(value in doctors for value in ('@example.test', '00000001', 'Demo qualification')), True)
                hospitals = run("CALL app_patient_hospital_directory('H01','Lahore',NULL)", client)
                expect('hospital directory returns active branch and approved roster',
                       ('H01' in hospitals and 'B01' in hospitals and 'D01' in hospitals), True)
                expect('hospital directory excludes contact and registration data',
                       not any(value in hospitals for value in ('@example.test', '00000003', 'Demo registration')), True)
                online_slots = run("CALL app_patient_open_slots(NULL,NULL,NULL,'Amina',NULL,'ONLINE',NULL)", client)
                expect('online open slots have no physical address', ('ONLINE' in online_slots and 'NULL' in online_slots), True)
                online_doctors = run("CALL app_patient_doctor_directory(NULL,NULL,'Amina',NULL,'ONLINE')", client)
                expect('online directory lists actual online schedule', ('D02' in online_doctors and 'ONLINE' in online_doctors), True)
                run("CALL app_patient_open_slots('Lahore',NULL,NULL,NULL,NULL,'ONLINE',NULL)", client, failure='1644')
                expect('unrecorded city returns no in-person slots',
                       run("CALL app_patient_open_slots('Karachi',NULL,NULL,NULL,NULL,'IN_PERSON',NULL)", client), '')
                run(f"CALL app_patient_revoke_session({session_call})", client)
                expect('patient logout revokes session', run(f"CALL app_patient_get_session({session_call})", client), '')
                revoked_hash = hashlib.sha256(bytes.fromhex(secrets.token_hex(32))).hexdigest()
                revoked_call = f"UNHEX('{revoked_hash}')"
                run(f"CALL app_patient_open_session('AC1',{revoked_call})", client)
                run("UPDATE ACCOUNT SET ACCOUNT_STATE='INACTIVE' WHERE ACCOUNT_CODE='AC1'")
                expect('inactive account session denied', run(f"CALL app_patient_get_session({revoked_call})", client), '')
                run(f"CALL app_patient_revoke_session({revoked_call})", client)
                run("UPDATE ACCOUNT SET ACCOUNT_STATE='ACTIVE' WHERE ACCOUNT_CODE='AC1'")
                run("CALL request_change('QA-R','QA-BK','P01','MOVE','demo','MAIN-2')", client)
                run("CALL resolve_change('QA-R','P01',1,'MAIN-2','QA-REPLACED')", client)
                run('SELECT SLOT_CODE FROM v_open_slot LIMIT 1', client, failure='1142')
                run("CALL released_visits('P01','P02')", client, failure='C08')
                run("CALL app_patient_provision_demo(NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL)",
                    client, failure='1370')
            if role == 'desk':
                beds = run("CALL branch_beds('R01','B01')", client).splitlines()
                expect('bed status', (len(beds), sum(int(b[-1]) for b in beds)), (5, 3))
                run("CALL branch_beds('R01','B02')", client, failure='C10')
                history = run("CALL branch_stays('R01','B01','P01')", client)
                expect('scoped stay history', (history.count('STAY1'), 'STAY2' in history), (3, False))
                run("CALL branch_stays('R01','B02','P01')", client, failure='C10')
            if role == 'doctor':
                run("CALL amend_note('NOTE','V1','D01','QA','FOLLOW_UP','demo')", client)
                run("CALL amend_note('BAD','V1','D01','QA','RELEASE_STATE','RELEASED')", client, failure='C29')
                expect('private note amendment', run("SELECT FOLLOW_UP FROM CONSULTATION WHERE VISIT_CODE='V1' AND RELEASE_STATE='PRIVATE'"), 'demo')
            if role == 'desk':
                run("UPDATE HOSPITAL SET STATE='INACTIVE'")
                run("CALL check_in('BK3','R01')", client, failure='C10 duty denied')
                run("UPDATE HOSPITAL SET STATE='ACTIVE'")
                print('PASS inactive hospital denied')
            if role == 'admin':
                report = "CALL hospital_overview('A01','H01','2025-05-11 19:00','2025-05-12 19:00')"
                expect('dashboard no specialty multiplication', run(report, client), '2\t1\t1\t1\t0\t3\t1\t0')
                run(report.replace('H01','H02'), client, failure='C10')
                run(report.replace('A01','R01'), client, failure='C10')
                run("CALL check_in('BK3','R01')")
                expect('dashboard waiting after arrival', run(report, client).split()[-1], '1')
                run("CALL add_hospital_preference('R01','H01','X','No')", client, failure='C10')
                run("CALL add_hospital_preference('A01','H01','QA3','Rollback')", client, failure='1062')
                expect('settings audit atomic', run("SELECT COUNT(*) FROM HOSPITAL_PREFERENCE WHERE PREFERENCE='Rollback'"), '0')
            denied_calls = [
                (forbidden, '1370'), ("CALL require_actor('P01','PATIENT')", '1370'),
                ("CALL record_receipt('X','BK1','1','CASH')", '1370'),
                ("SELECT CREDENTIAL_PROOF FROM ACCOUNT", '1142'),
                ("SELECT * FROM APP_PATIENT_SESSION", '1142'),
                ("UPDATE PERSON SET GIVEN_NAME='QA' WHERE PERSON_CODE='P01'", '1142'),
                ("CREATE TABLE unauthorized(x INT)", '1142'),
            ]
            if role != 'patient':
                denied_calls.append(("CALL app_patient_get_session(UNHEX(REPEAT('00',32)))", '1370'))
                denied_calls.append(("CALL app_patient_open_slots('Lahore',NULL,NULL,NULL,NULL,'IN_PERSON',NULL)", '1370'))
                denied_calls.append(("CALL app_patient_doctor_directory(NULL,NULL,NULL,NULL,NULL)", '1370'))
                denied_calls.append(("CALL app_patient_hospital_directory(NULL,NULL,NULL)", '1370'))
            for sql, code in denied_calls:
                run(sql, client, failure=code)
            print('PASS', role, 'allowed workflow and', len(denied_calls), 'denied operations')
    finally:
        run('DROP USER ' + principal)

provisioner_user = prefix + 'pv'
patient_user = prefix + 'pt'
provisioner_password = secrets.token_hex(32) + 'Aa1!'
patient_password = secrets.token_hex(32) + 'Bb2!'
provisioner_principal = "'" + provisioner_user + "'@'localhost'"
patient_principal = "'" + patient_user + "'@'localhost'"
run(f"CREATE USER {provisioner_principal} IDENTIFIED BY '{provisioner_password}'")
run(f"GRANT '{prefix}_patient_provisioner' TO {provisioner_principal}; SET DEFAULT ROLE '{prefix}_patient_provisioner' TO {provisioner_principal}")
run(f"CREATE USER {patient_principal} IDENTIFIED BY '{patient_password}'")
run(f"GRANT '{prefix}_patient' TO {patient_principal}; SET DEFAULT ROLE '{prefix}_patient' TO {patient_principal}")
try:
    with tempfile.NamedTemporaryFile(mode='w', dir=root) as provisioner_file, \
            tempfile.NamedTemporaryFile(mode='w', dir=root) as patient_file:
        provisioner_file.write('[client]\npassword=' + provisioner_password + '\n')
        provisioner_file.flush()
        patient_file.write('[client]\npassword=' + patient_password + '\n')
        patient_file.flush()
        provisioner_client = ['mysql', '--defaults-file=' + provisioner_file.name, *opts, '-u' + provisioner_user]
        patient_client = ['mysql', '--defaults-file=' + patient_file.name, *opts, '-u' + patient_user]
        provisioner_denials = [
            ("CALL app_patient_lookup_login('Sana.demo')", '1370'),
            ("CALL app_patient_open_slots('Lahore',NULL,NULL,NULL,NULL,'IN_PERSON',NULL)", '1370'),
            ("CALL app_patient_doctor_directory(NULL,NULL,NULL,NULL,NULL)", '1370'),
            ("CALL app_patient_hospital_directory(NULL,NULL,NULL)", '1370'),
            ("CALL book_slot('QA-PV','MAIN-1','P01','P01','19.99')", '1370'),
            ("SELECT CREDENTIAL_PROOF FROM ACCOUNT", '1142'),
            ("SELECT * FROM APP_PATIENT_SESSION", '1142'),
            ("SELECT * FROM PERSON", '1142'),
            ("INSERT INTO PERSON(PERSON_CODE,GIVEN_NAME,FAMILY_NAME) VALUES('NO','No','Access')", '1142'),
        ]
        for sql, code in provisioner_denials:
            run(sql, provisioner_client, failure=code)
        env = os.environ.copy()
        env.update({
            'SWCARE_DB_DRIVER': 'mysql',
            'SWCARE_MYSQL_SOCKET': str(root / 'mysql.sock'),
            'SWCARE_MYSQL_DATABASE': db,
            'SWCARE_MYSQL_PATIENT_USER': patient_user,
            'SWCARE_MYSQL_PATIENT_PASSWORD': patient_password,
            'SWCARE_MYSQL_PATIENT_PROVISIONER_USER': provisioner_user,
            'SWCARE_MYSQL_PATIENT_PROVISIONER_PASSWORD': provisioner_password,
            'SWCARE_PROVISIONING_SMOKE_DISPOSABLE': 'I_UNDERSTAND',
            'SWCARE_PROVISIONING_SMOKE_LOGIN': 'swcare.provisioning.' + secrets.token_hex(8),
        })
        smoke = subprocess.run(
            ['node', '--conditions=react-server', 'scripts/mysql-patient-provisioning-smoke.ts'],
            cwd=qa.parents[2], env=env, capture_output=True, text=True, timeout=60)
        if smoke.returncode or 'PASS fictional patient provisioning' not in smoke.stdout:
            raise RuntimeError('Patient provisioning adapter smoke failed')
        print(smoke.stdout.strip())
        directory_smoke = subprocess.run(
            ['node', '--conditions=react-server', 'scripts/mysql-patient-directory-smoke.ts'],
            cwd=qa.parents[2], env=env, capture_output=True, text=True, timeout=60)
        if directory_smoke.returncode or 'PASS MySQL directory routes' not in directory_smoke.stdout:
            details = (directory_smoke.stdout + directory_smoke.stderr).strip()
            raise RuntimeError('Patient directory route smoke failed: ' + (details or 'no diagnostic output'))
        print(directory_smoke.stdout.strip())
        login = env['SWCARE_PROVISIONING_SMOKE_LOGIN']
        expect('provisioned fictional person/patient/account', run(
            f"SELECT COUNT(*) FROM PERSON p JOIN PATIENT pt ON pt.PERSON_CODE=p.PERSON_CODE "
            f"JOIN ACCOUNT a ON a.PERSON_CODE=p.PERSON_CODE WHERE a.LOGIN='{login}'"), '1')
        expect('duplicate login rolls back extra person rows', run(
            "SELECT COUNT(*) FROM PERSON WHERE GIVEN_NAME='Fictional' AND FAMILY_NAME='Provisioning QA'"), '1')
        expect('duplicate login leaves one patient subtype', run(
            "SELECT COUNT(*) FROM PATIENT pt JOIN PERSON p ON p.PERSON_CODE=pt.PERSON_CODE "
            "WHERE p.GIVEN_NAME='Fictional' AND p.FAMILY_NAME='Provisioning QA'"), '1')
        booking_credentials = []
        for index in (1, 2):
            login = 'swcare.provisioning.' + secrets.token_hex(8)
            password = secrets.token_urlsafe(32)
            env.update({
                'SWCARE_PROVISIONING_SMOKE_LOGIN': login,
                'SWCARE_PROVISIONING_SMOKE_PASSWORD': password,
                'SWCARE_PROVISIONING_SMOKE_GIVEN_NAME': 'Fictional',
                'SWCARE_PROVISIONING_SMOKE_FAMILY_NAME': f'Booking QA {index}',
            })
            provision_booking_patient = subprocess.run(
                ['node', '--conditions=react-server', 'scripts/mysql-patient-provisioning-smoke.ts'],
                cwd=qa.parents[2], env=env, capture_output=True, text=True, timeout=60)
            if provision_booking_patient.returncode or 'PASS fictional patient provisioning' not in provision_booking_patient.stdout:
                details = (provision_booking_patient.stdout + provision_booking_patient.stderr).strip()
                raise RuntimeError('Booking-smoke patient provisioning failed: ' + (details or 'no diagnostic output'))
            booking_credentials.append((login, password))
        env.pop('SWCARE_PROVISIONING_SMOKE_PASSWORD', None)
        env.pop('SWCARE_PROVISIONING_SMOKE_GIVEN_NAME', None)
        env.pop('SWCARE_PROVISIONING_SMOKE_FAMILY_NAME', None)
        env.update({
            'SWCARE_AUTH_SMOKE_LOGIN': booking_credentials[0][0],
            'SWCARE_AUTH_SMOKE_PASSWORD': booking_credentials[0][1],
            'SWCARE_AUTH_SMOKE_LOGIN_2': booking_credentials[1][0],
            'SWCARE_AUTH_SMOKE_PASSWORD_2': booking_credentials[1][1],
            'SWCARE_BOOKING_SMOKE_DISPOSABLE': 'I_UNDERSTAND',
        })
        booking_smoke = subprocess.run(
            ['node', '--conditions=react-server', 'scripts/mysql-patient-booking-smoke.ts'],
            cwd=qa.parents[2], env=env, capture_output=True, text=True, timeout=90)
        if booking_smoke.returncode or 'PASS MySQL patient routes' not in booking_smoke.stdout:
            details = (booking_smoke.stdout + booking_smoke.stderr).strip()
            raise RuntimeError('Patient booking route smoke failed: ' + (details or 'no diagnostic output'))
        print(booking_smoke.stdout.strip())
        print('PASS provisioner denied direct table/routine access', len(provisioner_denials), 'denials')
finally:
    run('DROP USER ' + patient_principal)
    run('DROP USER ' + provisioner_principal)

run((qa / 'volume.sql').read_text())
expect('appointment volume', run('SELECT COUNT(*) FROM APPOINTMENT'), '968')
for start, end in [('2024-03-01','2024-05-01'), ('2025-05-12','2025-05-13'),
                   ('2024-04-01','2025-06-01'), ('2025-05-13','2025-05-14')]:
    period = f">='{start}' AND SERVICE_AT<'{end}'"
    reference = run(f"""SELECT COUNT(*),COUNT(DISTINCT PATIENT_CODE),COUNT(*)-COUNT(QUOTED_FEE),SUM(QUOTED_FEE)
      FROM v_service WHERE DOCTOR_CODE='D01' AND SERVICE_AT{period};
      SELECT COUNT(*) FROM v_service WHERE DOCTOR_CODE='D01' AND VISIT_NUMBER=1
      AND COMPLETED_AT>='{start}' AND COMPLETED_AT<'{end}'""")
    actual = run(f"CALL doctor_summary('D01','{start}','{end}')")
    expect('summary agrees with ranked view ' + start, actual.splitlines()[:2], reference.splitlines())
workload = (qa / 'plans.sql').read_text()
plans = run(workload)
availability = run(workload.split(';')[0])
expect('availability uses live-state key on skewed fixture', 'ix_outcome_slot' in availability, True)
print('PASS EXPLAIN ANALYZE workload executed')
# Inspect the actual report statements too, substituting only fixed lab literals.
reports = (qa.parent / '06_reports.sql').read_text()
for routine, parameter, value in [('branch_beds', 'p_branch', "'B01'"),
                                  ('hospital_overview', 'p_hospital', "'H01'")]:
    body = reports.split('CREATE PROCEDURE ' + routine + '(', 1)[1]
    statement = body[body.index('  SELECT'):].split(';', 1)[0].replace(parameter, value)
    statement = statement.replace('>=lo', ">='2025-05-11 19:00'").replace('<hi', "<'2025-05-12 19:00'")
    plan = run('EXPLAIN ANALYZE ' + statement)
    print('PASS', routine, 'plan executed', 'using slot range' if 'ix_slot' in plan else 'without slot range')

if len(sys.argv) == 3:
    target = Path(sys.argv[2]).resolve()
    if (target == root or target.parent != Path('/tmp').resolve()
            or not re.fullmatch(r'swcare\.[A-Za-z0-9]+', target.name)
            or target.stat().st_uid != os.getuid() or target.stat().st_mode & 0o077):
        raise ValueError('Expected a different private sandbox')
    other = ['--socket=' + str(target / 'mysql.sock') if a.startswith('--socket=') else a for a in owner]
    skip, datadir = run('SELECT @@skip_networking,@@datadir', other, None).split('\t')
    expect('separate restore server', (skip, Path(datadir).resolve()), ('1', target / 'data'))
    run('CREATE DATABASE ' + db + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin', other, None)
    dump = subprocess.check_output(['mysqldump', '--no-defaults', '--no-login-paths', '-uroot',
        '--protocol=SOCKET', '--socket=' + str(root / 'mysql.sock'), '--routines', '--triggers',
        '--single-transaction', '--hex-blob', '--skip-add-drop-table', '--set-gtid-purged=OFF',
        '--no-tablespaces', db], text=True)
    # Provision locked identity first. Column grants need the restored tables.
    ddl = (qa / 'owner.sql').read_text().replace('SCHEMA_TOKEN', db).replace('PREFIX_TOKEN', prefix)
    create, grants = ddl.split(';', 1)
    run(create, other)
    run(f"GRANT SELECT ON {db}.* TO '{prefix}_owner'", other)
    run(dump, other)
    run(grants, other)
    run(f"GRANT INSERT, DELETE ON {db}.APP_PATIENT_SESSION TO '{prefix}_owner'", other)
    for label, sql in [
        ('booking references', 'SELECT BOOKING_REFERENCE FROM APPOINTMENT ORDER BY BOOKING_REFERENCE'),
        ('patients', 'SELECT COUNT(*) FROM PATIENT'),
        ('admissions', 'SELECT COUNT(*) FROM ADMISSION'),
        ('occupied beds', 'SELECT WARD_CODE,BED_NUMBER,STAY_REFERENCE FROM OCCUPANCY WHERE EXITED_AT IS NULL ORDER BY WARD_CODE,BED_NUMBER'),
        ('branch history', "CALL branch_stays('R01','B01','P01')"),
        ('patient session procedure', "CALL app_patient_get_session(UNHEX(REPEAT('00',32)))"),
    ]:
        expect('separate restore ' + label, run(sql, other), run(sql))
