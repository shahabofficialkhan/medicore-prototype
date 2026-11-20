# Current state

**Snapshot:** 20 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference, slot-conflict behavior, and natural-language scheduling intake.
- Working pitch name: MediCore. The founder selected a responsive website prototype delivered from a single Next.js codebase for phone and desktop browsers using fictional Lahore clinic data.
- Booking Core (PR #2), Backend API validation & schedule replenishment (PR #4), Patient UI (PR #3 at `9c96292dcb6af3ea7b5bd505237b49f5f0d8ffd6`), and AI Intake (PR #5 at merge commit `ee3302f123fda841e9a7f4abd488cea931a9abf2`) are merged into `main`.
- AI Intake runs in simulated mode. The parser and handoff fixes from [PR #7](https://github.com/shahabofficialkhan/medicore-prototype/pull/7) are merged at `ddc4192`. Intake supports structured filters, clarification, manual fallback, and clinical handoff.
- The `feat/demo-schedule-coverage` branch expands the rolling eight-day demo to 4 Lahore areas, 8 fictional clinics, 12 fictional doctors, and 4 specialties. It adds read-only doctor and clinic summaries and scheduling help, completes the area-choice flow, and prompts for a date when the request mentions conflicting dates. Production build, 21 tests, and a simulated DOM run against the production server verified the new search-to-confirmation flow and the existing booking reference.
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: review the expanded demo branch and rehearse it on phone Safari before recording.
