# Current state

## Final local patient-demo checkpoint · 14 December 2026

[Local MySQL demo runbook](reviews/SWCare-Local-Demo-Runbook.md) · [Final application handoff](reviews/SWCare-Final-Application-Handoff.md) · [Draft integration PR #26](https://github.com/shahabofficialkhan/medicore-prototype/pull/26)

The separate `feature/swcare-submission-ready` integration branch is based on application head `1396809225b3dae8bdb77dbcbb2f106df5cf2fdd`. Runbook checkpoint `e0624b7cc9f40a81a9a1efd54536692a51a52618` documents a private local MySQL 26.7 demo at `http://127.0.0.1:3410/patient`. Patient sign-in/provisioning, actual doctor and hospital discovery/profile pages, open slots, saved booking, appointment history and same-reference recovery were manually verified in the browser against the isolated MySQL schema. A second request for the committed slot returned `409 SLOT_UNAVAILABLE`; the saved appointment was independently queried in MySQL.

Verification on the integration worktree: 62/62 automated tests passed; TypeScript check and Next.js 16.4.6 production build passed. Full restricted MySQL QA, application route smokes and a separate-server restore passed. `verify.py` passed the frozen database mapping and business-rule checks, including 43 InnoDB business relations and all 31 checks. Browser evidence is manual local MySQL demonstration, not automated browser E2E. A screenshot was captured in the session but not committed.

Private local configuration and fictional credentials are outside Git at `/tmp/swcare-demo-private/`; the sandbox socket is local-only and TCP networking is disabled. See the runbook for startup, Workbench socket access and private account use. The original `app/globals.css` worktree edit is preserved in the original application worktree, outside the integration branch.

Codex PR #24 currently contributes only an early staff API contract document, not staff backend routines or routes. Antigravity PR #25 adds a staff client and workspace UI but no corresponding `/api/staff/*` route handlers; its client calls currently have no backend. Neither incomplete staff implementation was integrated or enabled. Staff authentication, receptionist check-in, doctor completion, hospital reports through authenticated MySQL staff scope and staff dashboards remain disabled. No merge or deployment occurred.

**Next action** — use the private local URL for owner testing. Continue staff workflows only after reviewing and completing their approved authentication, scope and procedure contracts.

## Latest · MySQL patient discovery and booking checkpoint

[Progress log](reviews/SWCare-Copilot-Progress.md) · [API contract](API_CONTRACT.md) · [Draft application PR #22](https://github.com/shahabofficialkhan/medicore-prototype/pull/22)

Implementation commit `82dd5054389405fe2b734c908d46997224ce529d` adds live MySQL doctor/hospital directories and recorded online/in-person availability through restricted, patient-only procedures. MySQL pages now use actual future eligible sessions, active branches and approved affiliations; online results omit physical addresses and absent-city records remain empty. Authenticated patient booking still uses transactional `book_slot`, with patient-scoped receipts and replay protection. The frozen schema remains at 43 logical relations.

Verification: `npm test` passed 62/62; TypeScript check, Next.js 16.4.6 production build and `git diff --check` passed. Restricted QA on two disposable MySQL instances passed the directory and booking route smokes, provisioning/duplicate rollback, concurrent slot rejection, same-reference replay, authorization denials, report reconciliation and separate restore. A separate SQLite-mode browser layout smoke on `/patient`, `/doctors` and `/hospitals` found no horizontal overflow at 320, 390, 768 and 1440 px; it does not verify MySQL-backed browser flows. No MySQL browser E2E, accessibility audit, staff authentication, public deployment or external MySQL service was verified. The pre-existing unstaged `app/globals.css` edit remains preserved and excluded.

Staff authentication and authenticated doctor/admin/reception dashboards remain unimplemented; OPD/IPD workflows are not claimed. Patient self-registration stays disabled. No merge or deployment occurred.

**Next action** — present one consolidated staff-authentication proposal covering doctor, hospital administrator and receptionist identity resolution, session lifecycle, scope checks, provisioning contracts and restricted grants before adding staff database access.

## Phase 2 · Patient demo provisioning checkpoint

[Progress log](reviews/SWCare-Copilot-Progress.md) · [Draft application PR #22](https://github.com/shahabofficialkhan/medicore-prototype/pull/22) · [Independent implementation PR #23](https://github.com/shahabofficialkhan/medicore-prototype/pull/23)

The approved local-only patient provisioning path now uses `app_patient_provision_demo`: one atomic insert across `PERSON`, `PATIENT`, and `ACCOUNT`, with the existing fixed Argon2id proof format and unique login constraint. The locked owner has only the required insert rights; a separate `patient_provisioner` MySQL identity can execute only that routine. The interactive CLI prompts for the password without echo and stores no plaintext. It is not an HTTP endpoint, and public self-registration remains disabled.

Verification: `npm test` passed 58/58; TypeScript check, Next.js 16.4.6 production build, and `git diff --check` passed. The restricted QA/restore suite passed on two fresh private MySQL 26.7.0 sandboxes, including proof lookup, duplicate-login rollback, direct-table denial, and the unchanged 43 logical relations. Both sandboxes were stopped and removed. The interactive CLI has not been run with developer credentials. Implementation commit `3bf8359c4b1b7db8750cba33f1ec6b29219fe980` and the progress-document checkpoint are pushed to draft PR #22; no merge or deployment occurred. The original unstaged `app/globals.css` edit is preserved.

**Next action** — request approval for narrowly scoped read-only doctor/hospital directory routines and patient-role `EXECUTE` grants; live MySQL directories remain unavailable until then.

## Phase 2 · Local integration checkpoint (uncommitted)

[Progress log](reviews/SWCare-Copilot-Progress.md) · [Draft application PR #22](https://github.com/shahabofficialkhan/medicore-prototype/pull/22) · [Independent implementation PR #23](https://github.com/shahabofficialkhan/medicore-prototype/pull/23)

The local worktree selectively adopts PR #23's conventional search/manual booking presentation and safe demo gating; PR #23 remains open and mergeable, and was not merged. Fictional provider/facility directories are restricted to the non-production SQLite demo. MySQL pages do not present those fixtures as live records. Removed unsupported demo-profile fee, experience and qualification claims, and fixed stale slot selection during date changes. MySQL booking recovery now uses patient-bound minimal session storage and validates restored receipts. Reusable hospital overview/bed panels and decoders are presentation-only, not connected to authenticated MySQL routes.

Verification on this worktree: `npm test` passed 53/53; `npm exec -- tsc --noEmit`, `npm run build` (Next.js 16.4.6), and `git diff --check` passed. No MySQL smoke or responsive-browser test was run for these changes. The patient account-provisioning and all staff/dashboard/OPD/IPD work remain unimplemented; self-registration remains disabled. No commit, push, merge, or deployment occurred. The pre-existing unstaged `app/globals.css` edit is preserved.

**Next action** — obtain explicit approval for the narrowly scoped, local-only fictional patient-provisioning routine and execute-only provisioner role before implementing any new database permission or routine.

## 14 December 2026 · MySQL patient booking checkpoint

[Copilot progress log](reviews/SWCare-Copilot-Progress.md) · [API contract](API_CONTRACT.md) · [Draft application PR #22](https://github.com/shahabofficialkhan/medicore-prototype/pull/22) · [Pinned QA assessment](reviews/SWCare-Final-Quality-Assurance.md)

The authenticated patient vertical path now uses the restricted MySQL patient pool end to end: city-level Lahore open-slot search through `app_patient_open_slots`, reservation through `book_slot`, and patient-scoped saved receipt/history retrieval. Replayed request IDs return the committed receipt; the route reconciles a committed same-reference booking when a concurrent retry encounters `SLOT_UNAVAILABLE`. Booking ownership comes from the patient session; availability, specialty labels, locations, and any quoted fee come from the database. The restricted patient role receives procedure execution only; the schema remains at 43 logical relations.

Verification on a fresh isolated MySQL 26.7.0 sandbox: the route smoke passed city search, one-winner concurrent slot exclusion, same-reference concurrent replay, status-only receipt, cross-patient denial, session-bound ownership, fee/specialty fidelity, and booking persistence after logout/sign-in. `npm test` passed 43/43; TypeScript and production build passed. A production-mode browser check at 320, 390, 768, and 1440 px found no horizontal overflow or clipped controls. Its search request intentionally returned 503 because that visual-only server had no MySQL credentials; the separate restricted-MySQL route smoke passed. No public deployment, external MySQL, or production infrastructure is claimed. The prior unstaged `app/globals.css` edit remains preserved and excluded.

MySQL patient enrollment is still disabled, and MySQL AI intake is not connected; the manual search path remains usable. Doctor, desk, hospital/admin workflows remain unintegrated. Implementation checkpoint `31ffd4d` is in draft PR #22. No merge or deployment has occurred.

**Next action** — implement a reviewed, narrowly scoped provisioning path for fictional patient demo credentials before enabling the authenticated flow for demo users.

## 14 December 2026 · MySQL patient authentication checkpoint (previous milestone)

[Copilot progress log](reviews/SWCare-Copilot-Progress.md) · [Draft application PR #22](https://github.com/shahabofficialkhan/medicore-prototype/pull/22) · [Pinned QA assessment](reviews/SWCare-Final-Quality-Assurance.md)

Branch `feature/swcare-final-application` is based on pinned QA commit `3e11ff22602fd150262cf9cf17cd1910ad937fe5`. Adapter foundation `8d0c0a51e425d76734689fb121f33d3da269fc67` and patient auth checkpoint `7a16e9d23ee92448ec141e9c41b3962696795949` provide four restricted MySQL pools and a MySQL-backed patient login/session/profile-history path. The app-owned `APP_PATIENT_SESSION` table and five definer routines are outside the 43 logical business relations; runtime users receive routine execution, not direct table or credential reads. Login uses the exact case-sensitive account login and fixed Argon2id proof; only token digests are persisted, sessions expire after eight hours, and logout/account deactivation blocks later resolution.

Verification: 41/41 tests, TypeScript check and production build passed. Fresh MySQL 26.7.0 QA and restore sandboxes passed restricted-role checks, unchanged logical relation count, session revocation/inactive-account denial, and cross-server routine restore. An app-route smoke verified unknown/wrong login denial, successful temporary fictional login, profile/history access and logout revocation. Sandboxes and temporary credentials were removed. The original unstaged `app/globals.css` change is preserved and excluded.

MySQL registration remains disabled and seeded credential sentinels remain invalid. MySQL slot discovery and application booking/receipt routes are still disabled; doctor, desk, administrator and hospital workflows remain on their previous fail-closed boundary. No local production URL, public deployment or external MySQL infrastructure is claimed.

This authentication work was verified and is now extended by the patient booking checkpoint above.

## 14 December 2026 · QA review branch

[QA report](reviews/SWCare-Final-Quality-Assurance.md) · [Submission](reviews/SWCare-University-Submission.md) · [Frontend audit](reviews/SWCare-Frontend-Design-Audit.md)

Checkpoints d82c41d and ab507b5 add restricted execution tests, scoped reporting, audited settings, amendment coverage and independent restore verification on MySQL 26.7.0. The reviewed frontend still uses SQLite. MySQL 9.7 received a static review only.

**Next action** — verify an authenticated server-side booking through branch check-in and private completion on a fresh restricted QA installation.

## 14 December 2026 · Earlier MySQL course database

The [database handoff](reviews/SWCare-Final-Database-Handoff.md) documents checkpoint `ec5400f` on `feature/swcare-final-database` and its isolated fictional MySQL 26.7.0 run. The 43-relation schema, procedures, reports, concurrency tests and recovery checks ran locally. The application still uses SQLite. Application migration, deployment and production access controls remain outstanding.

**Next action** — Antigravity should verify one authenticated booking and receipt lookup through a restricted server-side MySQL adapter.

## Earlier application snapshot

**Snapshot:** 22 November 2026 PKT. **Local SWCare prototype milestone:** branch `feat/swcare-complete-prototype`, implementation commit `e87e2b71b7be50d9f7125436c25d7f6e994f581c`; no PR or deployment was requested.

- Patient flow update in the current uncommitted worktree: the compact Patient home now follows the documented chat-first flow (composer → focused clarification → provider choice → live slot choice → attendee → review → atomic save → restored home and Appointments drawer). The provider entry now establishes its demo workspace session before navigation, avoiding the previous unauthenticated workspace error. The former patient manual-search UI was removed. `npm run build` and `npm test` passed (31/31); a visual browser rehearsal could not be completed because the local server was not reachable from the sandbox after launch.
- Verified locally: clean `npm ci` (zero reported vulnerabilities), `npm run build`, and `npm test` (31/31). Production HTTP checks returned 200 for the patient entry, doctor and hospital directories/profiles, and both workspaces. A browser rehearsal completed a fictional guest booking and showed the same reference `MC-DEMO-0003` after refreshing the same tab.
- Verified with isolated SQLite at `/tmp/swcare-final-smoke/swcare.sqlite`: patient booking `MC-DEMO-0002` appeared in Dr. Amina’s workspace; check-in/completion changed the patient activity to completed. A hospital reception user saw seeded campus booking `MC-DEMO-0001`, completed it, and the admin report reflected the visit. All three rows remained after restarting the production server.
- The production app is running at `http://localhost:3341` against that temporary fictional database. Port 3200 and the existing worktree were left untouched.
- This is a local prototype, not production access control: workspace role selection is intentionally open. The hospital fixture has one campus. Staff/shift editing, leave/coverage requests, blocked-time and slot-close controls, cancellation/no-show, ledger review actions, ownership verification for guests across devices, speech intake, and full Urdu/Roman Urdu/Punjabi/Pashto support remain incomplete. Patient intake remains simulated by default; live OpenAI behavior was not tested in this milestone.
- The supplied design document provided mockups but no separate logo or reusable portrait assets. SWCare currently uses a temporary wordmark and fictional initials for portraits. Physical phone and screen-reader audits were not run.
- **Next action:** review the local branch and decide which remaining prototype gaps should be prioritized before any external release.

**Snapshot:** 21 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference, slot-conflict behavior, and natural-language scheduling intake.
- Working pitch name: MediCore. The founder selected a responsive website prototype delivered from a single Next.js codebase for phone and desktop browsers using fictional Lahore clinic data.
- Booking Core (PR #2), Backend API validation & schedule replenishment (PR #4), Patient UI (PR #3 at `9c96292dcb6af3ea7b5bd505237b49f5f0d8ffd6`), AI Intake (PR #5 at merge commit `ee3302f123fda841e9a7f4abd488cea931a9abf2` with parser fixes in PR #7 at `ddc419223fbe2c72fd601ec612f83c2245ac2f84`), and Provider Onboarding & Public Profiles (PR #9 at merge commit `417507b9ae09ad5fa4c03b1e3ce33a598e9fc7b1`) are merged into `main`.
- Provider onboarding milestone in [PR #9](https://github.com/shahabofficialkhan/medicore-prototype/pull/9): doctor and hospital registration, private profile desks, editable drafts from fictional notes with OpenAI client and deterministic local fallback, profile photo magic-byte validation, founder admin publishing gating, and linked public directories. Pending edits stay private until republished. Approved by Gemini Web on commit `5410b27cc694fcfbf5c132b8cf2b763d3662671f` and verified with physical iPhone preview (OpenAI live drafting left on local fallback).
- PR #8 expands the rolling eight-day schedule to four Lahore areas, eight fictional clinics, twelve doctors and four specialties. Intake supports area clarification, conflicting-date prompts and booking help. Search results include doctor and clinic summaries.
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: Milestone 4 (Demo Handoff) — run rehearsal on physical phone from stable `main`, record demo video (search, slot selection, saved confirmation, refresh proof, and slot conflict), align pitch deck, and verify signed-out links.

## SWCare academic database · 13 December 2026

The [Phase 1 MySQL type mapping](../database/mysql/README.md) in [draft PR #17](https://github.com/shahabofficialkhan/medicore-prototype/pull/17) follows the approved [PR #16](https://github.com/shahabofficialkhan/medicore-prototype/pull/16) baseline at `b4df3aa`. The [independent review of `00d0bab`](reviews/SWCare-Phase-1-MySQL-Mapping-Review.md) rates the mapping **Conditionally Approved**. Next, resolve and record the [outstanding mapping decisions](reviews/SWCare-Phase-1-MySQL-Mapping-Review.md#5-engineering-handoff). DDL, database execution and merge remain on hold.

Publish SWCare reviews, audits, validation reports, implementation assessments and handoffs in this repository, preferably under `docs/reviews/`. Push to the relevant PR branch or open a draft PR when appropriate. Keep review commits off `main`, preserve existing work and approved baselines, and exclude secrets. Each handoff must link the verified GitHub document, exact commit and applicable PR, then give the verdict, open decisions and next engineering target. If publication fails, preserve the local report and identify the blocker and recovery step. Merge only with explicit approval.
