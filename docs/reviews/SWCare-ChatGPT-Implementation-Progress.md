# SWCare — ChatGPT parallel implementation checkpoint

14 December 2026. Starting commit: [9e5dfc5](https://github.com/shahabofficialkhan/medicore-prototype/commit/9e5dfc5763e3c4c92f95fcd49ee4b4485457bfe1), the verified PR #22 head. QA baseline: 3e11ff22602fd150262cf9cf17cd1910ad937fe5.

## Delivered
- lib/hospital-reporting.ts: IANA Asia/Karachi day bounds, exact count decoding, aggregate reconciliation, composite bed identifiers, strict availability decoding, and ward totals.
- app/workspace/hospital-reporting/panels.tsx and panels.module.css: independent, read-only hospital overview and branch bed panels; explicit loading, unavailable and empty states; responsive grid; occupancy labels independent of color; scope-key mismatch suppresses stale rendering. No fabricated live metrics.
- tests/hospital-reporting.test.ts: seven fixture-based tests.

Selected because Copilot's published next task is account authentication and patient booking. No existing files, logical schema, SQL, grants, live databases, API routes, global styles or protected branch refs were changed. Unpublished local edits cannot be inspected. These are reusable modules, not yet enabled routes.

## Evidence
Executed locally in an isolated directory, Node 22.16.0 and TypeScript 5.8.3 (repository specifies Node >=24):
- node --experimental-strip-types --test tests/hospital-reporting.test.ts: 7 passed, 0 failed.
- TZ=America/New_York node --experimental-strip-types --test tests/hospital-reporting.test.ts: 7 passed, 0 failed.
- tsc --strict --noEmit --target ES2022 --module esnext --moduleResolution bundler lib/hospital-reporting.ts: passed.
- TypeScript transpileModule with ReactJSX: no TSX syntax errors. Not a React type check or rendering test.
- tinycss2 parsed 13 CSS rules and declarations without errors. Not a layout test.

GitHub connector provided source access. Git network DNS resolution failed in the isolated shell. No full repository install, Next build, browser rendering, MySQL connection, runtime permissions or deployed URL tested. No live integration claimed.

## Integration contract and decisions
FR-35/36: hospital_overview(staff,hospital,lo,hi) uses the admin pool and organization-wide scope; date bounds filter scheduled slot start, not actual completion time. Counts include all branches/departments and booking records including cancelled and replaced; approved doctors are current and distinct. Do not substitute branch-filtered figures or imply daily admissions are returned.

FR-39/42: branch_beds(staff,branch) uses the desk pool and current IPD permission. Bed numbers are exact strings within each ward. The procedure omits wards with zero configured beds and contains no patient data. The panel is a current snapshot, not an admission/transfer transaction. No authority to manage a bed is inferred from the panel.

After authenticating a session, resolving current staff duty and authorized scope on the server, call the existing role-allowlisted adapter. Use karachiDayBounds(day) to obtain lo/hi; pass the procedure's returned result sets to decodeHospitalOverview or decodeBranchBeds. Pass only decoded data to the relevant panel. For the overview, use a scope key binding authenticated session, hospital and day; for beds, bind session and branch. Clear data on scope/identity changes; never let a browser-supplied scope key authorize a read. The panel equality guard is presentation only. Map errors to unavailable, not zero. Do not add a public or demo bypass route. Keep unapproved release, collector and delegation policies disabled.

## Next action
Integrate the two panels in Copilot's authenticated workspace after reconciling its latest changes. Test exact SQL results, active/revoked staff, wrong hospital/branch, cross-role denial, day boundaries, stale responses and responsive rendering at 320/390/768/1440 px. Run repository Node 24 tests, type checking and production build. Separate write transactions and patient-specific stay history remain outstanding. Leave the PR in draft until review; no deployment or merge.

## Conventional booking update — 2026-12-14
Source baseline: Copilot 34a5b4e; independent reporting files retained. Manual patient search and directory navigation, explicit demo gating, profile time selection, manual booking form, receipt validation and search tests added. Rule-based intake retained in optional disclosure. Existing SQLite slot and booking routes reused; MySQL routes still return 503 DATABASE_DRIVER_UNAVAILABLE and no automatic fallback is permitted. MySQL directory requires approved placement/affiliation queries and scoped slot/booking/receipt routines before enabling. Only the fictional in-person catalog and single campus are supported; authorized dependent selection, branch-level booking and online modes are not implemented. No new dependencies, schema/grant changes or deployment. Tests added but execution and mobile browser verification not established in this connector session. Use Node >=24.7, npm ci, npm test, npm exec -- tsc --noEmit and npm run build; for fictional local demo set SWCARE_DB_DRIVER=sqlite and run npm run demo:seed then npm run dev. MySQL authentication remains from Copilot baseline.

## Integration checkpoint — 14 December 2026

Reconciled the independent branch 5573c1fc5ba7e5963a9f29e427da410350bee31e with Copilot 00d30e569b7ca1d7fb3762ccc9eac5bedecd0940 (booking implementation 31ffd4d). The new tree uses Copilot's latest environment, SQL, permissions, authentication, API, dependency and regression-test files verbatim. The independent directory gating and reporting panels, helpers and tests are retained. No SQL changes relative to the newer application baseline. No broad table permissions, main update, PR merge or deployment.

### New changes
- app/patient/page.tsx: conventional manual search first, actual MySQL booking panel enabled, explicit demo and unavailable driver states.
- app/booking-panel.tsx: preserve the newer authenticated workflow, separate MySQL recovery attempts from demo storage, restore only the signed-in owner's minimal attempt metadata, stop reading or writing cached demo receipts in MySQL, validate saved MySQL receipt identity and shape, open the backend-confirmed receipt and retain optional demo AI. Manual demo search restored.
- lib/mysql-booking-receipt.ts and tests/mysql-booking-receipt.test.ts: validate the exact SW-request reference, slot identity, recorded status, UTC timestamp and decimal fee/null; reject attempts owned by a different patient.
- Existing API contracts inherited: GET /api/slots (Lahore city-level in-person search), POST /api/bookings (session-bound slotId/requestId, statusOnly recovery), /api/patient (authenticated profile and history). Existing routines app_patient_open_slots, book_slot, app_patient_bookings and session routines unchanged.

### Evidence and limits
Locally executed new helper tests with Node 22.16.0 using node --experimental-strip-types --test tests/mysql-booking-receipt.test.ts: 4 passed, 0 failed. TypeScript 5.8.3 strict standalone helper check passed. Published helper and test blob hashes match local git hash-object. Copilot's 43/43 suite, full build and isolated MySQL booking smoke are reported in its checkpoint; not independently repeated here. GitHub connector is available; shell Git DNS fails, Node >=24.7, dependencies, mysql client/server and Docker are unavailable. No independent full npm ci/test/tsc/build, live MySQL or browser verification. Do not mark this submission-ready.

Full live doctor and hospital directories remain blocked: the patient role currently has SELECT on v_open_slot and EXECUTE on the restricted application routines only. Existing open-slot routine returns only a capped Lahore in-person schedule without stable doctor/location codes, and no authorized hospital organization/branch roster or complete public profile query exists in the inspected access model. Do not expose base tables. Approval required for narrow definer routines for public doctor directory/profile (approved locations, affiliations, recorded specialties/qualifications), public hospital/branch directory and approved roster, and exact stable-code availability filtering with corresponding EXECUTE-only grants. Fee remains null where not recorded; do not invent quotes. Staff-scoped reporting panels remain unwired pending staff authorization. Dependent booking and patient registration remain disabled.

Run on a clean local clone with Node >=24.7: npm ci; npm test; npm exec -- tsc --noEmit; npm run build. Copy .env.example to local configuration, select SWCARE_DB_DRIVER=mysql, configure only restricted runtime credentials for an isolated authorized QA database, and use the approved QA instructions to provision fictional accounts. Review prerequisites before npm run db:mysql:check, npm run db:mysql:booking-smoke, npm run db:mysql:patient-auth-smoke and the new patient booking smoke script. Never run fixture writes against production. Run npm run dev after setup. Keep PR #23 in draft until full verification.

The integration commit is identified by its two parent commits above and the PR #23 branch head; an exact self-referential hash cannot be stored inside its own commit.

Published integration commit: [0a4f04197660e75676c8e19e8bcff9180ded6e14](https://github.com/shahabofficialkhan/medicore-prototype/commit/0a4f04197660e75676c8e19e8bcff9180ded6e14). GitHub's raw PR status reports clean/mergeable and branch comparison reports zero behind the Copilot baseline. This is a source integration milestone, not a release approval.
