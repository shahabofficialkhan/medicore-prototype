# Current state

- The `feat/live-scheduling-intake` branch adds opt-in OpenAI scheduling extraction with strict structured output, a 12-second timeout, a 900-token cap and Manual search fallback. Simulated intake remains the default. Local safety and ambiguity checks run first, and live preferences must match the deterministic PKT parser. Mock verification, 30 automated tests, production build and temporary-SQLite booking smoke passed. Real OpenAI verification is pending private key configuration.
- Next action for this branch is independent review of the live intake draft PR.

**Snapshot:** 21 November 2026 PKT.

- Product scope agreed: nearby doctor search, clinic-controlled open slots, click-to-confirm booking, saved reference, slot-conflict behavior, and natural-language scheduling intake.
- Working pitch name: MediCore. The founder selected a responsive website prototype delivered from a single Next.js codebase for phone and desktop browsers using fictional Lahore clinic data.
- Booking Core (PR #2), Backend API validation & schedule replenishment (PR #4), Patient UI (PR #3 at `9c96292dcb6af3ea7b5bd505237b49f5f0d8ffd6`), AI Intake (PR #5 at merge commit `ee3302f123fda841e9a7f4abd488cea931a9abf2` with parser fixes in PR #7 at `ddc419223fbe2c72fd601ec612f83c2245ac2f84`), and Provider Onboarding & Public Profiles (PR #9 at merge commit `417507b9ae09ad5fa4c03b1e3ce33a598e9fc7b1`) are merged into `main`.
- Provider onboarding milestone in [PR #9](https://github.com/shahabofficialkhan/medicore-prototype/pull/9): doctor and hospital registration, private profile desks, editable drafts from fictional notes with OpenAI client and deterministic local fallback, profile photo magic-byte validation, founder admin publishing gating, and linked public directories. Pending edits stay private until republished. Approved by Gemini Web on commit `5410b27cc694fcfbf5c132b8cf2b763d3662671f` and verified with physical iPhone preview (OpenAI live drafting left on local fallback).
- PR #8 expands the rolling eight-day schedule to four Lahore areas, eight fictional clinics, twelve doctors and four specialties. Intake supports area clarification, conflicting-date prompts and booking help. Search results include doctor and clinic summaries.
- Internal pitch target: noon PKT on Sunday, 22 November 2026. The official announcement gives Monday, 23 November.
- Next action: Milestone 4 (Demo Handoff) — run rehearsal on physical phone from stable `main`, record demo video (search, slot selection, saved confirmation, refresh proof, and slot conflict), align pitch deck, and verify signed-out links.
