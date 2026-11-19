# Current state

**Snapshot:** 19 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference and slot-conflict behavior.
- Working pitch name: MediCore. Older HOSPITAL assets are research and possible design references.
- Development plan: one repository, Shahab plus one friend, Codex as builder, Argon as reviewer. Use DigitalOcean for later hosting.
- Latest verified work: Booking Core merged in PR #2. Backend fixes are awaiting review in draft [PR #4](https://github.com/shahabofficialkhan/medicore-prototype/pull/4) on `fix/booking-api-validation-and-schedule` (implementation commit `3ad03b2`). They validate slot-search values, replenish the rolling fictional SQLite schedule in a continuously running store without resetting reservations, and preserve idempotent booking references. `npm ci`, `npm run test:booking`, `npm run build`, and a production-server API smoke check passed with Node 24. AI provider access, patient UI, deployment, and DigitalOcean inventory remain unverified.
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: obtain ChatGPT review approval for the exact head of PR #4, then merge it before integrating the patient UI against the slots and bookings contract.
