# QA lab and Antigravity permission contract

Run only on newly initialized disposable servers. Keep the existing demo and application connections out of this exercise. The schema and user templates are DBA inputs. **Never run the unrendered templates or grant a role to an active account.**

## Reproduce

From `database/mysql` with the [local prerequisites](../README.md), use two private temporary directory names printed by two separate invocations of `./sandbox.sh init`. Assign the first path to `QA` and second to `RESTORE` in the same terminal. Both server processes must be running.

```sh
node credential.mjs
python3 verify.py "$QA" --recovery
python3 qa/access.py "$QA" "$RESTORE"
./sandbox.sh stop "$RESTORE"
./sandbox.sh stop "$QA"
```

The first test restarts QA only. The second creates new roles, a fresh schema, temporary local accounts, fictional patient accounts and 960 historical visits. It checks the server socket, networking and data directory, exercises the live doctor/hospital/slot routes and patient booking flow with the restricted pool, then verifies restore on the separate server. Temporary credentials remain in process memory or owner-only files; test users are removed. Schemas and locked roles remain inside disposable datadirs. Without the second path the cross-server exercise is skipped. No installed service should be restarted. [Core output](../evidence.txt) and [restricted run](access-results.txt) record separate runs.

## Install order and privilege boundary

1. Keep the adapter server-only. Use a new isolated schema per environment. Render `SCHEMA_TOKEN` and `PREFIX_TOKEN` with distinct new alphanumeric names starting with a letter, at most 12 characters for the prefix (the longest role name must fit MySQL's account-name limit). Restrict schema names to avoid wildcard database grants. The implementation uses `qa` plus a UUID in hex and a fresh prefix. Reject any collisions and stop at the first error.
2. Bootstrap with a DBA on an isolated server as in [access.py](access.py). Run 01. Apply [owner.sql](owner.sql). For each CREATE VIEW, TRIGGER or PROCEDURE in 02, 03, 04 and 06, set `DEFINER='PREFIX_TOKEN_owner'@'%'` before the object type. Run 05 only as a fictional fixture loader. The standalone course scripts without this rendering inherit the creator. Never promote that owner-root demo to a service.
3. Apply [application_support.sql](application_support.sql) after the core routines and before [roles.sql](roles.sql), rendering its schema and prefix tokens and setting each procedure's definer to the locked owner. It adds one adapter-owned session table outside the 43 logical business relations and narrowly scoped patient procedures, including fictional-account provisioning. The owner receives only the table writes required by those routines; runtime identities receive procedure execution, not table access.
4. Apply [roles.sql](roles.sql) once after all objects exist. It creates locked roles only. Provision dedicated identities independently and activate one matching role per connection pool. Review SHOW GRANTS and CURRENT_ROLE from a fresh connection. The migration role describes schema-scoped DDL and read access for reviewed migrations. It cannot provision roles or set arbitrary definers. A DBA must handle privileged DDL including trigger creation on binary-logged servers where required. Never grant SUPER or relax binary-log settings for this demo.
5. The locked owner has schema reads, routine execution, trigger and locking rights and object-specific writes, including the three inserts required to create a patient identity through the provisioning procedure. Some updates are column-limited. It cannot log in. Never assign this role to a user. Routines and views execute under the definer. Triggers always use their definer. The QA test checks the 28 core procedures, nine application-support procedures, seven views and 26 triggers. No runtime role has direct base-table DML, application-session table access, CREATE, helper execution or grant authority.
6. When restoring a dump onto a separate server, create the locked definer and its schema SELECT grant **before** views. Apply table grants after restoring tables. Check the exact principal in restored metadata. Restore the service roles separately through privileged deployment tooling. No credentials or account dumps belong in a database backup artifact.

| Pool | Allowed use | Server checks before binding |
|---|---|---|
| patient | Exact patient-login proof lookup, persisted patient session lifecycle, scoped booking history, doctor/hospital directories, open slots, bookings, change request and patient response, released visit summaries | The application verifies the fixed Argon2id proof before opening an eight-hour session. Recheck active patient purpose on every request. Bind booking/history actor IDs to the session; never trust an actor ID from the browser. |
| doctor | Publish, block, start, complete, prescribe, amend and summarize | Bind authenticated clinician, restrict schedule and reports to their scope and verify the patient relationship. |
| desk | Check in and IPD procedures including branch_stays | Bind staff from session and verify authorized branch, patient, action and responsible clinician. Separate clinical read authorization still applies. |
| admin | Read hospital overview and add a preference with audit event | Organization-wide active administrator acting for the selected hospital. No assignment or credential administration. |
| patient_provisioner | One-time local fictional patient account provisioning through `app_patient_provision_demo` | Separate execute-only MySQL identity used only by the interactive CLI over the private socket. Never configure this identity in the web application or expose a registration endpoint. |
| migration | Isolated reviewed DDL only | Keep disabled outside the migration window. Separate from runtime and application administration. |

No role receives `record_receipt`. Its legacy four parameters cannot prove a collector's authority. Patient login proof is available only through the exact-login, active-patient routine; direct `ACCOUNT` reads and application-session table access remain denied. No unrestricted clinical views are granted. The patient provisioner is a separately configured local CLI identity, not a web runtime pool. This permission set is deliberately insufficient for global directory administration, collector writes and unrestricted reporting. Do not solve missing access with a wildcard grant.

## API changes since PR #20

- `hospital_overview(staff,hospital,lo,hi)` requires an active organization administrator. It returns branch, department, distinct registered patient, current approved doctor and pending affiliation counts plus scheduled-period booking records, completed visits and waiting. All booking records include historical outcomes. Pending here means PENDING affiliations only. Bind UTC bounds for the desired local day.
- `branch_beds(staff,branch)` requires current IPD permission. Returns ward, type, bed number and availability without patient identifiers.

- `add_hospital_preference(staff,hospital,event,value)` inserts one preference and one history event atomically. A duplicate event rolls back the preference. No implicit deletion or replacement.
- `amend_note(event,visit,doctor,reason,field,value)` accepts COMPLAINT, OBSERVATIONS, PLAN or FOLLOW_UP. The existing `amend_visit` remains compatible. Both use private `apply_amendment`, serialize on the visit, preserve the prior snapshot and reset visibility. Do not expose arbitrary field names, release state or the helper.
- `branch_stays(staff,branch,patient)` returns two result sets, chronological movements for that patient at that branch and current ward capacity at that branch. Drain both and the final OK packet.
- `app_patient_doctor_directory(doctor_code,city,name,specialty,mode)` returns doctors with future eligible sessions and published future slots, recorded specialties, supported modes, nonprivate practice/branch locations and approved affiliations. It omits contact, qualification and clinical data.
- `app_patient_hospital_directory(hospital_code,city,name)` returns active hospitals/branches, departments/units and currently approved doctor affiliations. It omits private contact and registration data.
- `app_patient_open_slots(city,date,after,doctor,specialty,mode,location)` returns actual open future slots and public location/affiliation fields. `ONLINE` requires null city/location and returns no physical address. `IN_PERSON` may filter by recorded city and practice/branch code. Availability is point-in-time; `book_slot` remains authoritative.
- `verifyProof(message,storedBuffer)` in [credential.mjs](../credential.mjs) accepts the fixed Argon2id profile only. It rejects binary zero, invalid encoding, malformed lengths and unexpected cost parameters before hashing. Do not enable the seed identities for login. The application uses the same fixed profile, async Argon2 work, a two-operation cap, an eight-request queue, and a dummy proof for unknown or malformed records; excess requests receive a retryable unavailable response. Login is limited to already provisioned active patient accounts; MySQL patient enrollment remains disabled.
- For the app-level smoke, privately provision one fictional active patient account with a valid fixed-profile proof, set `SWCARE_AUTH_SMOKE_LOGIN` and `SWCARE_AUTH_SMOKE_PASSWORD` only in the local process environment, then run `npm run db:mysql:patient-auth-smoke`. It tests wrong-password rejection, session/profile/history retrieval, and logout revocation without printing credentials. The invalid seed accounts are not usable for this test.
- Patient self-registration remains disabled. For local demos, create a private environment file **outside the repository** with `SWCARE_DB_DRIVER=mysql`, `SWCARE_MYSQL_SOCKET`, `SWCARE_MYSQL_DATABASE`, `SWCARE_MYSQL_PATIENT_PROVISIONER_USER` and `SWCARE_MYSQL_PATIENT_PROVISIONER_PASSWORD`. Keep it owner-readable (`chmod 600`); do not put these credentials in `.env.local` or the web-server environment. Provision fictional details interactively; the CLI hides and confirms the password, creates the existing fixed Argon2id proof in memory, and never saves or prints the password:
  ```sh
  node --env-file=/absolute/path/to/private-provisioner.env --conditions=react-server scripts/provision-demo-patient.ts
  ```
  The provisioning identity can execute only `app_patient_provision_demo`; it has no direct table reads/writes or patient login/history permissions. Login remains case-sensitive and unique. Do not use real patient data.
- The disposable QA harness creates temporary patient and provisioner identities, checks that the provisioner cannot access unrelated routines or tables, creates a fictional patient, verifies the stored proof through the ordinary patient login lookup, and checks duplicate-login rollback. Run only with the fresh isolated sandboxes described above.
- The same harness runs `db:mysql:patient-directory-smoke` and provisions two additional temporary fictional patients for `db:mysql:patient-booking-smoke`. It exercises doctor/hospital directory output, online and in-person availability, city/location filters, privacy omissions, concurrent slot exclusion, same-reference replay, status-only receipt, cross-patient denial, session-bound booking ownership and persistent history. These are isolated MySQL results, separate from `npm test` and SQLite evidence.

## Local MySQL application setup

Use only a fresh private sandbox and an isolated schema installed under the reviewed QA contract. Create an owner-readable runtime environment file outside the repository containing `SWCARE_DB_DRIVER=mysql`, `SWCARE_MYSQL_SOCKET`, `SWCARE_MYSQL_DATABASE`, `SWCARE_MYSQL_PATIENT_USER` and `SWCARE_MYSQL_PATIENT_PASSWORD`. Configure the dedicated restricted patient role only; do not put migration, locked-owner, administrator, or `patient_provisioner` credentials in the web process. Keep a separate private environment file for the local provisioning CLI as described above. Set file permissions to `600`.

Start the app with that runtime file, for example:

```sh
node --env-file=/absolute/path/to/mysql-patient-runtime.env node_modules/next/dist/bin/next dev
```

The app's patient directory and availability routes return a clear service error if the selected MySQL pool is unavailable; they never fall back to SQLite. Visit `/doctors`, `/hospitals`, or `/patient` on the local Next.js server. The isolated QA seed currently contains Lahore records and an online schedule; an unrecorded city correctly returns no slots. No public MySQL listener or production deployment is part of this setup.
- For the complete patient search/booking smoke, use a fresh disposable `qa<32-hex>` sandbox with the fictional Lahore schedule and two privately provisioned active patient accounts. The restricted patient pool needs the existing login/session/history routines plus `app_patient_open_slots` and `book_slot`; it receives no direct table grants. Set both account/password pairs in the local process environment as `SWCARE_AUTH_SMOKE_LOGIN`, `SWCARE_AUTH_SMOKE_PASSWORD`, `SWCARE_AUTH_SMOKE_LOGIN_2`, and `SWCARE_AUTH_SMOKE_PASSWORD_2`, set `SWCARE_BOOKING_SMOKE_DISPOSABLE=I_UNDERSTAND`, and run `npm run db:mysql:patient-booking-smoke`. It checks city-level search, concurrent slot exclusion, same-reference replay, status-only receipt, cross-patient denial, session-bound ownership, and persistent history. The smoke intentionally requires at least two open Lahore slots and must not run against a non-disposable database.

## Operational limits

Only trusted services may call these procedures. SQL roles distinguish capabilities, not end users. A rogue client able to choose IDs can impersonate an actor within its pool. Recheck session, revocation and scope on every request, log access outside the frozen relations without clinical payloads, require strict connection modes and bind canonical inputs. Protect traffic and secrets independently for any nonlocal deployment.

Keep each write CALL on an idle autocommit connection. Lock order can differ between starting and completing a visit or moving a booking and claiming a destination. Reconcile durable IDs after deadlock 1213, timeout 1205 or a lost response. Retry only idempotent requests after full rollback. Tests observed two concurrent waiters in five paths. They do not prove deadlock freedom.
