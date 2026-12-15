# SWCare final application handoff

**Date:** 14 December 2026
**Integration branch:** `feature/swcare-submission-ready`
**Application base:** `1396809225b3dae8bdb77dbcbb2f106df5cf2fdd`
**Local runbook checkpoint:** `e0624b7cc9f40a81a9a1efd54536692a51a52618`
**Draft integration PR:** [#26](https://github.com/shahabofficialkhan/medicore-prototype/pull/26)
**Existing patient integration PR:** [#22](https://github.com/shahabofficialkhan/medicore-prototype/pull/22)

## Local application for owner testing

- **URL:** [http://127.0.0.1:3410/patient](http://127.0.0.1:3410/patient)
- **Database:** isolated MySQL 26.7 sandbox at `/tmp/swcare.nQspkHB0`, with networking disabled.
- **Private setup:** `/tmp/swcare-demo-private/`; runtime and provisioner environment files and fictional login details are owner-readable (`0600`) and are not in Git.
- **Account:** read `/tmp/swcare-demo-private/patient-login.txt` locally. Its password is intentionally not copied into this document, the PR, or this chat.
- **Startup, shutdown, restart, provisioning, and Workbench instructions:** [SWCare local MySQL demo runbook](SWCare-Local-Demo-Runbook.md).
- The application is the Next.js development server bound to loopback, not a production deployment. Keep the current server and private sandbox running while testing.

## Verified patient functionality

Manually tested in the browser in explicit MySQL mode:

1. Signed in with the locally provisioned fictional patient.
2. Searched the recorded doctor directory and opened an actual doctor profile.
3. Opened the active hospital directory and a hospital profile with its recorded active branches and approved roster.
4. Searched actual future Lahore in-person availability and selected a returned slot.
5. Confirmed only after booking was saved; the receipt showed the reference, doctor, campus, PKT time and “Fee not quoted.”
6. Navigated/reloaded to patient booking history and recovered the same persisted reference.
7. Retried the same slot/reference and received the original saved booking. A new request attempting the already-booked slot received HTTP `409 SLOT_UNAVAILABLE`.
8. Queried the actual isolated MySQL schema independently: one matching appointment row, `CONFIRMED`, bound to the provisioned fictional patient and recorded doctor/session/slot.

Actual demo records are fictional. The seeded schedule has Lahore in-person records and an online schedule. No additional-city data, fee, ratings or provider qualifications were fabricated. A browser screenshot of the patient booking history was captured in the session; it is not committed to the repository.

## Automated and database verification

- `npm test` — **62/62 passed**.
- `npm exec -- tsc --noEmit` — passed.
- `npm run build` — passed with Next.js 16.4.6.
- `git diff --check` — passed for committed documentation.
- `python3 database/mysql/verify.py <private demo sandbox>` — passed the frozen mapping, seed, integrity, transaction/concurrency and business-rule checks. The output verified 249 mapped attributes, 53 keys, 71 foreign-key groups, 43 InnoDB business relations and all 31 declared checks.
- `python3 database/mysql/qa/access.py <private QA sandbox> <private restore sandbox>` — passed restricted role checks, 28 core and nine application procedures, seven views, 26 triggers, the unchanged 43 logical relations, provisioning/duplicate rollback, directory route smoke, patient booking route smoke, cross-patient denial, concurrent booking exclusion, idempotent retry, report reconciliation and separate-server restore.
- The manually exercised browser flow used the separate local demo schema; the disposable QA schema and restore server were used for their isolated automated tests.
- No public-hosted deployment or external MySQL infrastructure was used or verified.

## Integration review and limitations

- The branch is a separate integration worktree based on the verified PR #22 head. It preserves the pre-existing CSS change in the original worktree.
- Reviewed Codex PR #24 at `94ff87369d0731fe88008badb93b01beef31c7e6`: its diff from the application head contains only `docs/reviews/SWCare-Staff-API-Contract.md`, which labels implementation as in progress. No staff database routines, grants or routes were integrated.
- Reviewed Antigravity PR #25 at `3cc7799f3263656065aac71d1fd74b1c00891222`: it adds a workspace UI, CSS, frontend staff client, and client tests, but no matching `/api/staff/*` route handlers or database procedures. The current staff API calls have no implementation behind them. This incomplete feature was not integrated or enabled.
- Consequently, authenticated receptionist check-in, treating-doctor consultation completion, authenticated hospital reporting, staff dashboards, OPD/IPD workflows and clinical authorization are **not implemented in MySQL mode**. Do not select SQLite demo roles as a substitute for MySQL staff identity.
- Public patient self-registration remains disabled. Fictional patient provisioning uses a separate local execute-only CLI identity; it is not configured in the app runtime.
- The app is for fictional coursework demonstration only; it is not approved for real patient data, clinical use, public hosting, or production authentication.
- No PR was merged and no deployment was performed.

## Next action

The owner can test the running local patient flow now. Before enabling staff workflows, review the final staff authentication/session model, hospital/branch/doctor scope enforcement, constrained procedure allowlists, and tests for OPD check-in through treating-doctor completion and hospital reporting.
