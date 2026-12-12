# SWCare current state

**12 December 2026 PKT** · Reviewed against `main` at `023ec09`, the merge of [PR #13](https://github.com/shahabofficialkhan/medicore-prototype/pull/13). SWCare is the product name. The repository remains `medicore-prototype`.

## Implemented on SQLite

- Patients can browse fictional doctors and hospitals or use simulated scheduling intake. The database owns slot availability and saves the booking before returning a reference. Guests can retrieve the receipt in the same browser session. Signed-in patients have account activity.
- Independent doctors can publish times and record visits. The demo hospital has one campus with affiliation review, a roster, outpatient check-in and completion, walk-ins and reports. Workspace roles are simulated. Finance entries are examples only.
- The [API contract](API_CONTRACT.md) covers the shared records. The patient intake route uses the local parser. Provider profile drafting is a separate integration.

## What remains

| Status | Scope |
| --- | --- |
| Approved but not built | [Basic inpatient care](PROTOTYPE_REQUIREMENTS.md#basic-inpatient-care) covers admission, general and ICU beds, transfers, discharge and occupancy history. OPD completion never starts a stay. |
| Planned | The [semester team plan](DBMS_TEAM_PLAN.md) adapts `0f0792d`. No MySQL schema, migration, application adapter or MySQL test run was verified. SQLite remains the runnable backend. |
| Proposed | [Clinical data, delegated access, fee reporting and additional controls](PROTOTYPE_REQUIREMENTS.md#proposals-and-decisions) await review. The separate public Lahore directory preview is absent from this build. Its listings cannot supply bookable times. |
| Blocked | The team still needs to settle D1–D8 and choose a shared MySQL version before finalizing policy-dependent design and version-specific SQL. |

**Known booking gap.** After affiliation approval, the hospital's search for Dr. Hira Example returns both Example Clinic and Demo Community Hospital. Filters lack a practice identifier. The review screen and receipt show the selected slot's clinic. No UI or booking behavior changed in this documentation update.

## Local verification

On Node 24.22.0, 32 tests passed and the production build succeeded. A loopback check with isolated fictional SQLite data verified simulated intake, a new booking (201), replay with the same reference (200), conflict (409), removal from open slots, reception check-in and completion, and one completed visit in the campus report. No live AI call, browser usability audit, MySQL run or inpatient test was performed.

**Next action** — Review the [open semester decisions](PROTOTYPE_REQUIREMENTS.md#proposals-and-decisions) with the team and record which proposals to accept.

## Historical milestones

<details>
<summary>November 2026 notes preserved for context. Server addresses, worktree status and next actions below are historical.</summary>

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

</details>
