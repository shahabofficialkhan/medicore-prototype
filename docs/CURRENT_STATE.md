# Current state

**Snapshot:** 19 November 2026 PKT.

- The founder selected a responsive website prototype, delivered from a single Next.js codebase for phone and desktop browsers. The demo uses fictional Lahore clinic data. The patient searches by area and optional filters, selects an open slot, and receives a booking reference once SQLite saves the reservation.
- Booking Core merged into main in [PR #2](https://github.com/shahabofficialkhan/medicore-prototype/pull/2). The website uses its live booking endpoints and its SQLite store.
- The website milestone adds the manual search, open slots in PKT, saved confirmation, and refresh on a slot conflict. The sample scheduling request is labeled simulated. An AI provider and DigitalOcean deployment are separate tasks.
- Internal pitch target is noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: review the `feat/patient-ui` pull request and verify the full booking flow in a phone browser before recording.
