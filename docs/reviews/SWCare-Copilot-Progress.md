# SWCare Copilot implementation progress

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
