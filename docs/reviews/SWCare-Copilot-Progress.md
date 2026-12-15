# SWCare Copilot implementation progress

## Final local integration and owner-testing checkpoint · 14 December 2026

- **Integration branch:** `feature/swcare-submission-ready`, isolated worktree based on verified app head `1396809225b3dae8bdb77dbcbb2f106df5cf2fdd`.
- **Local runbook commit:** `e0624b7cc9f40a81a9a1efd54536692a51a52618`. Final handoff and this progress update are in the next documentation checkpoint.
- **Draft PR target:** [#26](https://github.com/shahabofficialkhan/medicore-prototype/pull/26); no merge or deployment.
- **Running local URL:** `http://127.0.0.1:3410/patient` against a fresh private MySQL 26.7 sandbox with networking disabled. Private environment files and fictional login details are under `/tmp/swcare-demo-private/`, mode `0600`; none are in Git.

### Completed and verified in this sprint

- Installed the frozen MySQL schema, reviewed application procedures and restricted patient/doctor/desk/admin roles on the private sandbox; created a separate execute-only patient provisioner identity. Provisioned one fictional patient through the approved hidden-password CLI.
- Manually tested in the browser against MySQL: patient sign-in; live doctor/hospital directories and doctor/hospital profiles; actual future Lahore slot search; slot selection and transaction-backed confirmation; appointment history after navigating/reloading; same-reference retry and status-only receipt recovery. A new request for the committed slot returned `409 SLOT_UNAVAILABLE`.
- Independently queried MySQL and confirmed exactly one matching committed appointment for the fictional patient, with the recorded doctor and slot. The booking carried no fabricated fee.
- Captured a browser screenshot of the saved appointment history in this session; it is not committed.
- `npm test` — **62/62 passed**; `npm exec -- tsc --noEmit` — passed; `npm run build` — passed on Next.js 16.4.6.
- `python3 database/mysql/verify.py <private demo sandbox>` — passed mapping and DB integrity/business-rule checks: 249 attributes, 53 keys, 71 FK groups, 43 InnoDB business relations and all 31 declared checks.
- `python3 database/mysql/qa/access.py <private QA sandbox> <private restore sandbox>` — passed restricted grants/denials, all directory and patient booking route smokes, provisioning duplicate rollback, concurrent slot protection, replay, report checks and independent restore.
- Runbook: [SWCare-Local-Demo-Runbook.md](SWCare-Local-Demo-Runbook.md). Full final limitations/evidence: [SWCare-Final-Application-Handoff.md](SWCare-Final-Application-Handoff.md).

### Team integration review and remaining limitations

- Codex PR #24 at head `94ff87369d0731fe88008badb93b01beef31c7e6` differs from the app base only by an early staff API contract document. It does not contain staff SQL procedures/grants or executable staff routes, so it was not integrated as working functionality.
- Antigravity PR #25 at head `3cc7799f3263656065aac71d1fd74b1c00891222` adds workspace UI, CSS, a frontend staff client, and client tests, but no matching `/api/staff/*` route handlers or database procedures. Its current staff calls have no backend, so this incomplete branch was reviewed but not integrated or enabled.
- MySQL staff authentication, receptionist check-in, treating-doctor completion, hospital reports through authenticated scope, staff dashboards and OPD/IPD workflows remain disabled/unimplemented. Patient self-registration stays disabled. No actual MySQL browser E2E for staff, public deployment or external infrastructure was performed.
- The original `app/globals.css` edit remains untouched in the original worktree and is not included in this branch.
- Temporary QA and restore sandboxes are disposable; only the named demo sandbox is intended to remain running for owner testing.

**Next action:** owner tests the private local URL using the credentials file. Continue staff workflows only after their authentication, scope, procedure and authorization contracts are complete and reviewed.

## Phase 2 · Live MySQL patient discovery and booking checkpoint

- **Branch:** `feature/swcare-final-application`
- **Implementation commit:** `82dd5054389405fe2b734c908d46997224ce529d`.
- **Application PR:** [#22 — draft application integration](https://github.com/shahabofficialkhan/medicore-prototype/pull/22). No merge or deployment occurred.
- **Approved scope:** read-only patient doctor/hospital discovery and open-slot search using the approved procedure/permission proposal. No new logical relations were added; runtime access remains procedure-only.

### Completed implementation

- Added patient-only `EXECUTE` access to `app_patient_doctor_directory`, `app_patient_hospital_directory`, and the expanded `app_patient_open_slots`; removed direct patient access to `v_open_slot`. Directory results use actual eligible future sessions, published future slots, active organizations and approved affiliations. Contact details, qualification claims, clinical data, fees and ratings are not exposed.
- Connected MySQL `GET /api/doctors`, `GET /api/hospitals`, and `GET /api/slots` to the restricted patient pool. Directories support recorded doctor/name/specialty/city/mode and hospital/branch/profile discovery. Availability supports actual cities, online/in-person modes, dates, doctor/specialty and practice/branch location filters. Online results omit physical addresses; unrecorded cities return no rows.
- Kept transactional `book_slot` as the availability authority. Preserved signed-in patient ownership, scoped receipt retrieval, idempotent request replay and explicit MySQL failure responses without SQLite fallback.
- Extended the disposable QA harness to provision two temporary fictional patient accounts and exercise the real directory and booking route handlers, including concurrent slot exclusion and same-reference replay. Test passwords are generated in process and not logged.
- Updated the [API contract](../API_CONTRACT.md), [MySQL QA/local setup instructions](../../database/mysql/qa/README.md), and [database README](../../database/mysql/README.md).
- Preserved the pre-existing unstaged [`app/globals.css`](../../app/globals.css) user change; it is not included in the implementation commit.

### Changed files

- Routes and discovery UI: [doctor API](../../app/api/doctors/route.ts), [hospital API](../../app/api/hospitals/route.ts), [slot API](../../app/api/slots/route.ts), [booking API](../../app/api/bookings/route.ts), patient booking panel, and doctor/hospital directory and profile pages.
- MySQL procedures and grants: [application support SQL](../../database/mysql/qa/application_support.sql), [patient role](../../database/mysql/qa/roles.sql), and [restricted QA installer](../../database/mysql/qa/access.py).
- Adapters, validation, and smoke tests: `lib/mysql-patient-directory.ts`, `lib/mysql-directory-filters.ts`, `lib/mysql-patient-bookings.ts`, `lib/slot-filters.ts`, and `scripts/mysql-patient-directory-smoke.ts`.
- Documentation: [API contract](../API_CONTRACT.md), [QA setup](../../database/mysql/qa/README.md), and [database README](../../database/mysql/README.md).

### Tests actually executed

- `npm test` — **62/62 passed**.
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed with Next.js 16.4.6; `/api/doctors`, `/api/hospitals`, `/doctors`, `/hospitals`, profiles and patient routes compiled.
- `git diff --check` — passed.
- `python3 database/mysql/qa/access.py <private QA sandbox> <private restore sandbox>` — passed on two isolated disposable MySQL instances. Confirmed 28 core procedures, nine application procedures, seven views, 26 triggers and the unchanged 43 logical relations; existing restricted-role checks, directory privacy/scope, actual Lahore/online data, empty unrecorded-city results, fictional patient provisioning and duplicate rollback all passed.
- The same run passed the MySQL directory route smoke and authenticated patient route smoke: city-level search, simultaneous slot exclusion, same-reference replay, status-only receipt, cross-patient denial, session-bound owner identity, fee/specialty fidelity, and persistent history. Volume reconciliation, report checks and separate-server restore also passed.
- A local SQLite-mode browser layout smoke on `/patient`, `/doctors`, and `/hospitals` at 320, 390, 768 and 1440 px found no horizontal overflow. It validates only the local demo presentation, not MySQL-backed browser flows or accessibility.
- No MySQL-backed browser E2E, full responsive/accessibility audit, staff-auth test, public deployment or external MySQL infrastructure was exercised. The tested schedule contains actual Lahore records; no additional-city data was fabricated. The online availability route was exercised, but the concurrent booking smoke covers in-person Lahore slots.

### Remaining work and blockers

- Staff authentication and scoped role/hospital/branch/doctor sessions are not implemented. New staff database procedures or grants require a consolidated security proposal and approval.
- Doctor, hospital-admin and receptionist dashboards remain unconnected to MySQL. OPD/IPD workflows and clinical authorization are not claimed.
- Patient self-registration remains disabled; fictional account provisioning is an approved local-only CLI, not an HTTP endpoint.
- No local production URL, public deployment, hosted MySQL, browser E2E or responsive evidence is claimed. No merge or deployment occurred.

**Exact next action:** present one consolidated staff-authentication proposal covering doctor, hospital administrator and receptionist identity resolution, session lifecycle, scope checks, provisioning contracts, and restricted grants before adding staff database access.

## Phase 2 · Approved patient provisioning checkpoint

- **Branch:** `feature/swcare-final-application`
- **Implementation commit:** `3bf8359c4b1b7db8750cba33f1ec6b29219fe980`.
- **Application PR:** [#22 — draft MySQL application integration](https://github.com/shahabofficialkhan/medicore-prototype/pull/22).
- **Independent PR:** [#23](https://github.com/shahabofficialkhan/medicore-prototype/pull/23), head `767858290ecaeffb4f629b510af3022e037f2aba`, still open and mergeable. It was inspected, not merged.
- The user approved this patient-provisioning scope only. Staff authentication and other new database permissions remain unapproved.

### Completed implementation

- Added definer routine `app_patient_provision_demo`. It validates the fixed Argon2id proof shape and required identity fields, then inserts `PERSON`, `PATIENT`, and active `PATIENT` `ACCOUNT` rows in one transaction. The schema's unique login key prevents duplicate accounts; failed inserts roll back.
- Granted the locked, non-login owner only the additional inserts needed for those three tables. Added `PREFIX_TOKEN_patient_provisioner`, granted **only** `EXECUTE` on the provisioning routine, and added a dedicated allowlisted `patient_provisioner` pool. The pool is separate from the four web runtime pools and is not included in the normal MySQL health check.
- Added an interactive local CLI. It accepts fictional profile details, prompts for and confirms an un-echoed password, hashes it with the existing Argon2id profile, and never saves or prints the plaintext password. No HTTP registration endpoint was added; patient self-registration remains disabled.
- Extended the disposable QA harness to verify the execute-only boundary, successful provisioning, Argon2id proof verification through ordinary patient login lookup, duplicate-login rollback, unchanged 43-relation inventory, and restored routines.
- Updated the QA instructions and database README with the private, owner-only environment-file invocation. No credentials were committed.

### Changed files

- Provisioning and runtime: [application routines](../../database/mysql/qa/application_support.sql), [locked-owner grants](../../database/mysql/qa/owner.sql), [runtime roles](../../database/mysql/qa/roles.sql), [QA installer](../../database/mysql/qa/access.py), [MySQL config](../../lib/mysql-config.ts), [MySQL client](../../lib/mysql-client.ts), [provisioning adapter](../../lib/mysql-patient-provisioning.ts), [interactive CLI](../../scripts/provision-demo-patient.ts), [QA smoke](../../scripts/mysql-patient-provisioning-smoke.ts), and [package scripts](../../package.json).
- Verification and instructions: [provisioning tests](../../tests/mysql-patient-provisioning.test.ts), [MySQL role tests](../../tests/mysql-config.test.ts), [QA instructions](../../database/mysql/qa/README.md), [database decisions](../../database/mysql/README.md), and [.env.example](../../.env.example).
- The preceding local directory/recovery checkpoint and its files are recorded below. The pre-existing unstaged [CSS change](../../app/globals.css) remains untouched and excluded.

### Tests actually executed

- `npm test` — **58/58 passed**.
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed with Next.js 16.4.6.
- `git diff --check` — passed.
- `python3 database/mysql/qa/access.py <fresh QA sandbox> <fresh restore sandbox>` — passed on two isolated MySQL 26.7.0 instances. The suite verified 28 core procedures, seven app procedures, seven views, 26 triggers, the unchanged 43 logical relations, all existing role checks, successful proof lookup, duplicate transaction rollback, provisioner denials, and restore. Both sandboxes were stopped and removed. This run used fictional test data only.
- The interactive terminal prompt was not run against a developer-configured MySQL account. No public deployment or responsive-browser test was run.

### Remaining work and blockers

- Doctor/hospital directories remain demo-only; no live MySQL directory query or online/additional-city search is implemented.
- Doctor, administrator, and receptionist authentication, scoped dashboards, and connected OPD/IPD workflows remain unimplemented.
- Patient self-registration stays disabled. The new provisioner is a local CLI only and must not be configured in the web-server environment.
- Implementation commit `3bf8359` and the progress-document checkpoint were pushed to draft PR #22. No merge or deployment occurred.

**Exact next action:** seek approval for a separate, read-only MySQL doctor/hospital directory procedure and patient-role `EXECUTE` grants before implementing live directory queries.

## Phase 2 · PR reconciliation and directory safety checkpoint

- **Branch:** `feature/swcare-final-application`
- **Latest committed checkpoint:** `00d30e569b7ca1d7fb3762ccc9eac5bedecd0940`
- **Application PR:** [#22 — draft MySQL application integration](https://github.com/shahabofficialkhan/medicore-prototype/pull/22); no changes from this checkpoint are committed or pushed.
- **Independent PR:** [#23](https://github.com/shahabofficialkhan/medicore-prototype/pull/23), head `767858290ecaeffb4f629b510af3022e037f2aba`, currently open and GitHub reports `MERGEABLE` against the application branch. It was inspected/fetched for comparison only; it was not merged.

### Completed implementation

- Reused the safe portions of PR #23's conventional doctor/hospital search and manual-booking entry path. Demo directory routes and static provider/facility profiles now render only when `SWCARE_DB_DRIVER=sqlite` outside production; MySQL mode clearly says live profiles are not implemented rather than showing fabricated records.
- Added doctor name, specialty, area, and supported-mode filters for the local fictional directory. Removed fabricated doctor fee, experience, and qualification claims from demo profiles. Doctor time selection now offers only returned open slots, clears stale slot selections on date changes, and carries the chosen slot ID into booking.
- Made conventional search visible before optional AI assistance in the booking panel. Kept MySQL search separate from demo search and persisted MySQL recovery attempts under a patient-bound, minimal session-storage key; validate recovered receipts against their slot and request reference.
- Added strict decoders and presentation-only panels for PR #23's hospital overview and branch bed capacity. These are **not** connected to authenticated MySQL routes and do not provide authorization.
- Preserved the pre-existing unstaged `app/globals.css` user change; it is not part of this integration.

### Changed files

- Patient/search UI: [patient page](../../app/patient/page.tsx), [booking panel](../../app/booking-panel.tsx), [doctor directory](../../app/doctors/page.tsx), [doctor profile](../../app/doctors/%5Bslug%5D/page.tsx), [time picker](../../app/doctors/%5Bslug%5D/time-picker.tsx), and [hospital directory](../../app/hospitals/page.tsx).
- Search and booking validation: [directory search](../../lib/directory-search.ts), [MySQL receipt validation](../../lib/mysql-booking-receipt.ts), [directory tests](../../tests/directory-search.test.ts), and [receipt tests](../../tests/mysql-booking-receipt.test.ts).
- Report presentation: [hospital reporting decoder](../../lib/hospital-reporting.ts), [read-only panels](../../app/workspace/hospital-reporting/panels.tsx), [panel styles](../../app/workspace/hospital-reporting/panels.module.css), and [report tests](../../tests/hospital-reporting.test.ts).

### Tests actually executed

- `npm test` — **53/53 passed**.
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed with Next.js 16.4.6.
- `git diff --check` — passed.
- No MySQL server/route smoke, provisioning, staff authentication, hospital authorization, or responsive-browser test was run for this local checkpoint. Prior MySQL booking evidence remains in the preceding checkpoint and is not new verification of these UI changes.

### Remaining work and blockers

- Patient demo-account provisioning remains blocked pending approval of a narrowly scoped routine and provisioner role; public self-registration stays disabled.
- MySQL doctor/hospital directory queries, additional cities/modes, staff login/session authorization, doctor/admin/reception dashboards, and connected OPD/IPD workflows remain unimplemented.
- Reporting panels remain presentation-only, and MySQL mode continues to expose only the existing patient search/booking workflow.
- Current changes are local and uncommitted. No PR was merged and no deployment was attempted.

**Exact next action:** obtain approval for the proposed local-only, fictional patient provisioning mechanism before adding any provisioning routine or permission; keep all new security-sensitive database access blocked until approved.

## 14 December 2026 · MySQL patient booking checkpoint

- **Branch:** `feature/swcare-final-application`
- **Base:** pinned QA commit `3e11ff22602fd150262cf9cf17cd1910ad937fe5`
- **Previous checkpoint:** `34a5b4e` (patient authentication)
- **PR:** [#22 — draft MySQL application integration](https://github.com/shahabofficialkhan/medicore-prototype/pull/22)
- **Database tested:** fresh isolated MySQL 26.7.0 sandbox only. No existing service or database was changed.
- **Implementation checkpoint commit:** `31ffd4d` (`feat: integrate MySQL patient booking flow`).

### Completed implementation

- Added restricted procedure `app_patient_open_slots` for future open, in-person Lahore slots and database-recorded doctor specialties. Granted its execution only to the patient role; runtime users still have no direct logical-table access.
- Connected MySQL `GET /api/slots?city=Lahore` to that procedure. The UI shows city-level filters, exact recorded specialty data, UTC-backed PKT times, and “Fee not quoted” when the schema has no fee. It does not infer a neighborhood or fabricate a fee.
- Connected MySQL `POST /api/bookings` to the authenticated patient session and existing transactional `book_slot` procedure. The server binds actor and patient identity from the session, ignores submitted owner IDs, rejects guest/dependent booking in MySQL mode, and retrieves the saved receipt only through patient-scoped history.
- Reconciles concurrent identical requests after `SLOT_UNAVAILABLE`; if the same patient/reference/slot was committed by the competing request it returns that saved receipt, otherwise it preserves the unavailable or request-conflict response.
- Added a guarded disposable-schema smoke for slot search, competing reservations, identical concurrent reference replay, receipt/status lookup, cross-patient denial, owner binding, and persistent history.
- Updated the API contract, QA smoke instructions, environment example and current-state handoff. Preserved the pre-existing unstaged `app/globals.css` change and excluded it from the checkpoint.

### Changed files

- Patient API/UI: [slots route](../../app/api/slots/route.ts), [bookings route](../../app/api/bookings/route.ts), [patient page](../../app/patient/page.tsx), [booking panel](../../app/booking-panel.tsx).
- Restricted MySQL support: [application procedures](../../database/mysql/qa/application_support.sql), [patient role](../../database/mysql/qa/roles.sql), [QA installer](../../database/mysql/qa/access.py), [MySQL client](../../lib/mysql-client.ts), [patient booking adapter](../../lib/mysql-patient-bookings.ts), [filter validation](../../lib/slot-filters.ts), [booking types](../../lib/booking-store.ts).
- Tests and docs: [adapter tests](../../tests/mysql-config.test.ts), [route smoke](../../scripts/mysql-patient-booking-smoke.ts), package script, [.env.example](../../.env.example), [API contract](../API_CONTRACT.md), [QA instructions](../../database/mysql/qa/README.md), and this progress log.

### Tests actually executed

- `npm test` — **43/43 passed**.
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed with Next.js 16.4.6.
- Guarded application route smoke on the private MySQL sandbox — passed city-level search, concurrent slot exclusion, identical request replay, status-only receipt, cross-patient denial, session-bound owner, fee/specialty fidelity, and persistent booking history after logout and re-login.
- Restricted MySQL QA/restore suite — rerun after this batch on two private MySQL 26.7.0 sandboxes and passed: six app procedures, 28 core procedures, 43 logical relations, grants/denials, restore, and existing checks.
- Production-mode responsive check — at **320, 390, 768, and 1440 px**, no document overflow or clipped controls. This visual-only server had no MySQL credentials and correctly returned 503 for search; the separate restricted-MySQL smoke verified the real route.
- No production deployment, external MySQL URL, screen-reader audit or public endpoint is claimed.

### Remaining work and blockers

- MySQL patient enrollment and secure provisioning of fictional demo credentials remain disabled/unimplemented.
- MySQL AI intake is not connected; the manual city-level search remains usable.
- Doctor, desk, administrator and hospital workflows remain unintegrated. OPD/IPD workflows and full dashboard authorization are not claimed.
- No hosted/persistent external MySQL infrastructure or verified public deployment exists.
- The pre-existing unstaged `app/globals.css` change remains excluded.

**Exact next action:** define and implement a reviewed, narrowly scoped provisioning path for fictional patient demo credentials; keep enrollment disabled until the security boundary and tests are approved.

## 14 December 2026 · MySQL patient authentication checkpoint

- **Branch:** `feature/swcare-final-application`
- **Base:** pinned QA commit `3e11ff22602fd150262cf9cf17cd1910ad937fe5`
- **Adapter commit:** `8d0c0a51e425d76734689fb121f33d3da269fc67`
- **Patient auth commit:** `7a16e9d23ee92448ec141e9c41b3962696795949`
- **PR:** [#22 — draft MySQL application integration](https://github.com/shahabofficialkhan/medicore-prototype/pull/22)
- **Database tested:** isolated MySQL 26.7.0 only. No existing service or database was changed.

### Completed implementation

- Added the app-owned `APP_PATIENT_SESSION` table and five narrowly scoped definer procedures for exact-login proof lookup, session open/resolve/revoke, and patient booking history. The table is outside the 43 logical business relations; QA confirms the logical relation count remains 43. The patient runtime role can execute the routines but cannot select credentials or access the session table directly.
- Added fixed-profile Argon2id verification using Node's asynchronous API. It preserves the exact case-sensitive login, uses a dummy proof for unknown or malformed records, limits work to two active derivations and eight queued checks, and returns a retryable 503 when saturated.
- Connected `/api/patient` MySQL login, session lookup/logout, profile and booking-history reads. Sessions use random HttpOnly/SameSite=Lax cookies; only SHA-256 token digests are stored. Resolve checks active patient purpose every request; logout deletes the current session. Patient history returns booking metadata only, not clinical records.
- Kept MySQL registration disabled until a reviewed provisioning path exists. Invalid seed proof sentinels remain unusable. This batch commits no credentials or real patient data.
- Kept SQLite fallback disabled in MySQL mode. The patient sign-in UI hides registration when the MySQL endpoint reports enrollment unavailable and presents account login exactly as entered.
- Updated the result parser to accept the explicit bare OK packet returned by no-row stored procedures. Preserved the pre-existing unstaged `app/globals.css` change.

### Changed files

- Application/API/UI: [patient route](../../app/api/patient/route.ts), [patient profile](../../app/patient/profile/page.tsx), [patient store types](../../lib/patient-store.ts).
- MySQL adapter/auth: [client](../../lib/mysql-client.ts), [patient auth](../../lib/mysql-patient-auth.ts), [credential verifier](../../lib/mysql-credentials.ts), [result parser](../../lib/mysql-results.ts), [timestamp mapper](../../lib/mysql-values.ts).
- Database contract and QA: [application support SQL](../../database/mysql/qa/application_support.sql), [runtime roles](../../database/mysql/qa/roles.sql), [QA installer/tests](../../database/mysql/qa/access.py), [QA instructions](../../database/mysql/qa/README.md).
- Tests and operations: [credential tests](../../tests/mysql-credentials.test.ts), [adapter tests](../../tests/mysql-config.test.ts), [patient auth smoke](../../scripts/mysql-patient-auth-smoke.ts), package scripts/Node version, `.env.example`, [API contract](../API_CONTRACT.md), and [current state](../CURRENT_STATE.md).

### Tests actually executed

- `npm test` — **41/41 passed**. Includes SQLite prototype tests, adapter tests, fixed-profile credential cases, sentinel/malformed-proof rejection, and Argon2 queue capacity.
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed with Next.js 16.4.6.
- `python3 qa/access.py <QA sandbox> <restore sandbox>` on two fresh private MySQL 26.7.0 instances — passed. Verified four restricted roles, 28 core and five app procedures under the locked definer, 43 core relations unchanged, direct credential/session-table denial, exact-case login lookup, patient session resolve/logout, disabled-account denial, cross-patient history denial, all existing dashboard/bed checks, and restored app-session routine.
- App route smoke on the isolated MySQL schema — passed unknown-login and wrong-password rejection, successful Argon2id login, persisted cookie session, profile/history retrieval, and logout revocation. The transient fictional password existed only in process memory, the runtime user was dropped, and the seeded proof was reset to its invalid sentinel.
- Both MySQL sandboxes were stopped and removed. This is separate from the SQLite test evidence.

### Remaining work and blockers

- MySQL patient registration/enrollment is disabled. A secure, separately authorized way to provision fictional Argon2id credentials is not yet implemented; no working demo password is committed.
- `/api/slots` and `/api/bookings` remain fail-closed in MySQL mode. No application-level open-slot mapping, `book_slot`, authenticated receipt replay, duplicate/concurrent route booking, or patient cancellation flow is claimed.
- Doctor, desk, admin and hospital routes remain unintegrated. No OPD/IPD workflows, dashboard SQL integration, deployment, local production URL, public URL or MySQL 9.7/8.4 test is claimed.
- Responsive browser checks at 320, 390, 768 and 1440 pixels, screen-reader interactions and screenshots were not run.
- The pre-existing unstaged `app/globals.css` change remains excluded from the commits.

**Exact next action:** build a safe public open-slot mapping from the approved MySQL relations, then integrate authenticated patient slot selection, `book_slot`, committed receipt/history retrieval and idempotent retry as one tested application workflow. Keep the route disabled until those checks pass.
