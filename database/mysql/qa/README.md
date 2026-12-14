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

The first test restarts QA only. The second creates new roles, a fresh schema, temporary local accounts and 960 historical visits. It checks the server socket, networking and data directory. It uses random temporary credentials in owner-only files and removes its test users. Schemas and locked roles remain inside disposable datadirs. Without the second path the cross-server exercise is skipped. No installed service should be restarted. [Core output](../evidence.txt) and [restricted run](access-results.txt) record separate runs.

## Install order and privilege boundary

1. Keep the adapter server-only. Use a new isolated schema per environment. Render `SCHEMA_TOKEN` and `PREFIX_TOKEN` with distinct new alphanumeric names starting with a letter, at most 15 characters for the prefix. Restrict schema names to avoid wildcard database grants. The implementation uses `qa` plus a UUID in hex and a fresh prefix. Reject any collisions and stop at the first error.
2. Bootstrap with a DBA on an isolated server as in [access.py](access.py). Run 01. Apply [owner.sql](owner.sql). For each CREATE VIEW, TRIGGER or PROCEDURE in 02, 03, 04 and 06, set `DEFINER='PREFIX_TOKEN_owner'@'%'` before the object type. Run 05 only as a fictional fixture loader. The standalone course scripts without this rendering inherit the creator. Never promote that owner-root demo to a service.
3. Apply [roles.sql](roles.sql) once after all objects exist. It creates locked roles only. Provision dedicated identities independently and activate one matching role per connection pool. Review SHOW GRANTS and CURRENT_ROLE from a fresh connection. The migration role describes schema-scoped DDL and read access for reviewed migrations. It cannot provision roles or set arbitrary definers. A DBA must handle privileged DDL including trigger creation on binary-logged servers where required. Never grant SUPER or relax binary-log settings for this demo.
4. The locked owner has schema reads, routine execution, trigger and locking rights and object-specific writes. Some updates are column-limited. It cannot log in. Never assign this role to a user. Routines and views execute under the definer. Triggers always use their definer. The QA test checks all 28 procedures, seven views and 26 triggers. No runtime role has direct base-table DML, CREATE, helper execution or grant authority.
5. When restoring a dump onto a separate server, create the locked definer and its schema SELECT grant **before** views. Apply table grants after restoring tables. Check the exact principal in restored metadata. Restore the service roles separately through privileged deployment tooling. No credentials or account dumps belong in a database backup artifact.

| Pool | Allowed use | Server checks before binding |
|---|---|---|
| patient | Open slots, bookings, change request and patient response, released visit summaries | Authenticated patient or verified delegate, exact grant, related subject and reference. Never trust an actor ID from the browser. |
| doctor | Publish, block, start, complete, prescribe, amend and summarize | Bind authenticated clinician, restrict schedule and reports to their scope and verify the patient relationship. |
| desk | Check in and IPD procedures including branch_stays | Bind staff from session and verify authorized branch, patient, action and responsible clinician. Separate clinical read authorization still applies. |
| admin | Read hospital overview and add a preference with audit event | Organization-wide active administrator acting for the selected hospital. No assignment or credential administration. |
| migration | Isolated reviewed DDL only | Keep disabled outside the migration window. Separate from runtime and application administration. |

No role receives `record_receipt`. Its legacy four parameters cannot prove a collector's authority. No login reader or unrestricted clinical views are granted. This permission set is deliberately insufficient for full login, global directory administration, collector writes and unrestricted reporting. Build a narrowly authorized service path before enabling those actions. Do not solve missing access with a wildcard grant.

## API changes since PR #20

- `hospital_overview(staff,hospital,lo,hi)` requires an active organization administrator. It returns branch, department, distinct registered patient, current approved doctor and pending affiliation counts plus scheduled-period booking records, completed visits and waiting. All booking records include historical outcomes. Pending here means PENDING affiliations only. Bind UTC bounds for the desired local day.
- `branch_beds(staff,branch)` requires current IPD permission. Returns ward, type, bed number and availability without patient identifiers.

- `add_hospital_preference(staff,hospital,event,value)` inserts one preference and one history event atomically. A duplicate event rolls back the preference. No implicit deletion or replacement.
- `amend_note(event,visit,doctor,reason,field,value)` accepts COMPLAINT, OBSERVATIONS, PLAN or FOLLOW_UP. The existing `amend_visit` remains compatible. Both use private `apply_amendment`, serialize on the visit, preserve the prior snapshot and reset visibility. Do not expose arbitrary field names, release state or the helper.
- `branch_stays(staff,branch,patient)` returns two result sets, chronological movements for that patient at that branch and current ward capacity at that branch. Drain both and the final OK packet.
- `verifyProof(message,storedBuffer)` in [credential.mjs](../credential.mjs) accepts the fixed Argon2id profile only. It rejects binary zero, invalid encoding, malformed lengths and unexpected cost parameters before hashing. Do not enable the seed identities for login. Use a bounded worker pool in an application, as the sample verifier is synchronous. The app has no MySQL authentication adapter in this revision.

## Operational limits

Only trusted services may call these procedures. SQL roles distinguish capabilities, not end users. A rogue client able to choose IDs can impersonate an actor within its pool. Recheck session, revocation and scope on every request, log access outside the frozen relations without clinical payloads, require strict connection modes and bind canonical inputs. Protect traffic and secrets independently for any nonlocal deployment.

Keep each write CALL on an idle autocommit connection. Lock order can differ between starting and completing a visit or moving a booking and claiming a destination. Reconcile durable IDs after deadlock 1213, timeout 1205 or a lost response. Retry only idempotent requests after full rollback. Tests observed two concurrent waiters in five paths. They do not prove deadlock freedom.
