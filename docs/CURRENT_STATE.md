# Current state

**Snapshot:** 20 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference, slot-conflict behavior, and natural-language scheduling intake.
- Working pitch name: MediCore. The founder selected a responsive website prototype delivered from a single Next.js codebase for phone and desktop browsers using fictional Lahore clinic data.
- Booking Core (PR #2), Backend API validation & schedule replenishment (PR #4), Patient UI (PR #3 at `9c96292dcb6af3ea7b5bd505237b49f5f0d8ffd6`), and AI Intake (PR #5 at merge commit `ee3302f123fda841e9a7f4abd488cea931a9abf2`) are merged into `main`.
- AI Intake milestone in [PR #5](https://github.com/shahabofficialkhan/medicore-prototype/pull/5) provides `POST /api/intake` supporting four states (`ready`, `clarify`, `handoff`, `manual_search`), PKT clock resolution (`Asia/Karachi`), clinical safety boundary routing medical inquiries to care-team handoff without medical advice, honest "Simulated AI · PKT clock" labeling, and resilient manual search fallback. Verified via 13/13 passing tests and headless Chrome E2E browser automation across mobile (390px) and desktop (1280px).
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: execute Milestone 4 (rehearse search-to-confirmation and slot-conflict flow on a physical mobile device, record demo video, verify pitch deck links while signed out) ahead of Milestone 5 (DigitalOcean hosting).
