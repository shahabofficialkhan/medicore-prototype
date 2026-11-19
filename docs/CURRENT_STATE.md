# Current state

**Snapshot:** 20 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference, slot-conflict behavior, and natural-language scheduling intake.
- Working pitch name: MediCore. The founder selected a responsive website prototype delivered from a single Next.js codebase for phone and desktop browsers using fictional Lahore clinic data.
- Booking Core (PR #2), Backend API validation & schedule replenishment (PR #4), and Patient UI (PR #3 at `9c96292dcb6af3ea7b5bd505237b49f5f0d8ffd6`) are merged into `main`.
- AI Intake milestone implemented on `feat/ai-intake`: provides `POST /api/intake` supporting four states (`ready`, `clarify`, `handoff`, `manual_search`), PKT clock resolution (`Asia/Karachi`), clinical safety boundary routing medical inquiries to care-team handoff without medical advice, honest "Simulated AI · PKT clock" labeling, and resilient manual search fallback. Verified via 13/13 passing unit tests (`npm run test`) and headless Chrome E2E browser automation across mobile (390px) and desktop (1280px).
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: submit PR for `feat/ai-intake` for Gemini Web review, address any feedback, and merge into main once explicit approval is confirmed ahead of Milestone 4 (Demo rehearsal) and Milestone 5 (Hosting).
