# Current state

**Snapshot:** 19 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference and slot-conflict behavior.
- Working pitch name: MediCore. Older HOSPITAL assets are research and possible design references.
- Development plan: one repository, Shahab plus one friend, Codex as builder, Argon as reviewer. Use DigitalOcean for later hosting.
- Latest verified work: Milestone 2 Booking Core is open for review in [PR #2](https://github.com/shahabofficialkhan/medicore-prototype/pull/2) on `feat/booking-core` (latest behavior commit `4bc3f57`). It adds fictional SQLite-backed `GET /api/slots` and atomic `POST /api/bookings`, including saved-reference replay, slot-conflict handling, and rejection of new reservations for past or started slots. The fictional schedule rolls forward from the PKT clock. `npm ci`, `npm run test:booking`, `npm run build`, and a production-server API smoke check passed with Node 24. AI provider access, patient UI, deployment, and DigitalOcean inventory remain unverified.
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: review and merge PR #2, then integrate the patient UI against the slots and bookings contract while AI intake remains a separate focused task.
