# Current state

**Snapshot:** 19 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference and slot-conflict behavior.
- Working pitch name: MediCore. Older HOSPITAL assets are research and possible design references.
- Development plan: one repository, Shahab plus one friend, Codex as builder, Argon as reviewer. Use DigitalOcean for later hosting.
- Latest verified work: Milestone 1 starter setup is open for review in [PR #1](https://github.com/shahabofficialkhan/medicore-prototype/pull/1) on `chore/project-bootstrap`. The private repository is [shahabofficialkhan/medicore-prototype](https://github.com/shahabofficialkhan/medicore-prototype). `npm ci`, `npm run build`, and a local HTTP `GET /` smoke check passed with Node 24; `node:sqlite` is available. The app is a fictional landing screen only: AI provider access, booking behavior, deployment, and DigitalOcean inventory remain unverified.
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: after PR #1 merges to `main`, start the booking core and patient UI in parallel from the shared API contract.
