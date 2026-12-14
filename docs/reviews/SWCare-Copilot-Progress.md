# SWCare Copilot implementation progress

## 14 December 2026 · Batch 1 checkpoint (partial)

- **Branch:** `feature/swcare-final-application`
- **Base:** pinned QA commit `3e11ff22602fd150262cf9cf17cd1910ad937fe5`
- **Implementation commit:** `8d0c0a51e425d76734689fb121f33d3da269fc67`
- **PR:** Not yet published.
- **MySQL evidence:** fresh fictional schema and four temporary restricted runtime users on MySQL 26.7.0. The private sandbox was stopped and removed. No existing MySQL service or database was changed.

### Completed implementation

- Added a server-only `mysql2/promise` adapter with four role-specific pools: patient, doctor, desk and administrator. Each pool requires explicit `SWCARE_DB_DRIVER=mysql`, a private absolute socket path, an isolated schema and its own runtime credentials. Owner and migration identities are not accepted by the adapter.
- Configured UTC sessions, strict SQL mode, `utf8mb4_0900_bin`, string timestamps, exact decimal transport, BIGINT string handling and disabled multi-statements.
- Added parameterized `v_open_slot` reads, role-allowlisted stored-procedure calls and complete stored-procedure result-set parsing.
- Added explicit SQLite development mode and fail-closed guards. MySQL selection does not fall back to SQLite; SQLite-backed APIs are disabled in production.
- Added `db:mysql:check` and `db:mysql:booking-smoke` commands. They are integration checks, not a MySQL-backed application login flow.

### Existing application recovery

- **Completed in the existing prototype:** Next.js App Router, React and TypeScript app; fictional SQLite patient search/booking and request replay; SQLite-backed patient sessions; demo doctor and hospital workspaces; provider profile workflow; scheduling intake with a simulated/default path. The current QA review records prior SQLite test and build evidence.
- **Partially implemented:** the database SQL and access-control roles are present on the pinned QA commit, but no app route calls them yet. The local demo role selector and legacy SQLite sessions remain development-only behavior.
- **Missing or still simulated:** MySQL account authentication, authenticated server sessions, public doctor/hospital search and area mapping from MySQL, application booking/receipt retrieval, scoped dashboard queries, complete FR-26–FR-42 hospital operations, and integrated OPD/IPD workflows. Seed credential placeholders are invalid for login. No user-facing MySQL route is enabled.

### Changed files

- Configuration and dependencies: [`.env.example`](../../.env.example), [`package.json`](../../package.json), [`package-lock.json`](../../package-lock.json).
- API guards: [`bookings`](../../app/api/bookings/route.ts), [`patient`](../../app/api/patient/route.ts), [`provider-desk`](../../app/api/provider-desk/route.ts), [`slots`](../../app/api/slots/route.ts) and [`workspace`](../../app/api/workspace/route.ts).
- SQLite-backed page guards: [hospital profile](../../app/hospitals/%5Bslug%5D/page.tsx), [provider directory](../../app/providers/page.tsx) and [provider profile](../../app/providers/%5Bid%5D/page.tsx).
- Adapter: [`database-mode.ts`](../../lib/database-mode.ts), [`mysql-client.ts`](../../lib/mysql-client.ts), [`mysql-config.ts`](../../lib/mysql-config.ts), [`mysql-results.ts`](../../lib/mysql-results.ts) and [`mysql-values.ts`](../../lib/mysql-values.ts).
- Verification: [`mysql-booking-smoke.ts`](../../scripts/mysql-booking-smoke.ts), [`mysql-check.ts`](../../scripts/mysql-check.ts), [`mysql-config.test.ts`](../../tests/mysql-config.test.ts), [`patient-registration.test.ts`](../../tests/patient-registration.test.ts) and [`workspace.test.ts`](../../tests/workspace.test.ts).

The pre-existing unstaged `app/globals.css` sizing change was preserved and excluded from the implementation commit.

### Tests actually executed

- `npm test` — **38/38 passed** (SQLite prototype and adapter-configuration/result handling tests; separate from MySQL evidence).
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed.
- On the isolated MySQL 26.7.0 sandbox, `npm run db:mysql:check` — all four restricted pools connected with UTC, strict SQL mode and the expected collation; patient `v_open_slot` returned a row.
- On that same sandbox, `npm run db:mysql:booking-smoke` — committed a fixture booking, replayed the same reference, denied a mismatched patient and rejected a second booking of the slot. The `desk.branch_stays` call returned both result sets.
- **Limit:** smoke tests pass fictional fixture actor IDs directly. They do not prove account login, session authentication, browser/API ownership, revocation, application routes, concurrency through the application or receipt access through an authenticated session.

### Blockers and remaining work

- The schema has no runtime login-proof reader; seeded credentials use a denial sentinel. A narrowly scoped, reviewed authentication mechanism and secure fictional credential provisioning are prerequisites to enabling MySQL routes.
- The approved runtime pools lack broad data access by design. Do not grant `record_receipt`; collector authority remains unapproved.
- No local production URL or public deployment was verified. MySQL 9.7/8.4, hosted persistence and production secrets were not tested.
- The audit’s responsive widths (320, 390, 768 and 1440), screen-reader interactions and role-specific dashboard corrections were not re-tested in this checkpoint.
- No screenshots were captured.

**Exact next action:** add and test a narrowly scoped account-authentication/session path using only the approved identity relations; then integrate patient slot discovery, booking and authorized replay/receipt retrieval into the Next.js routes. Keep all unsupported workflows disabled until their permissions and data mappings are verified.
