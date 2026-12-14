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
