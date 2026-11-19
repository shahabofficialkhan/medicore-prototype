# MediCore repository instructions

- Read docs/CURRENT_STATE.md and docs/PROTOTYPE_REQUIREMENTS.md before planning or editing. Consult docs/API_CONTRACT.md for integration and docs/AI_KNOWLEDGE.md for product context. Current founder decisions and build requirements take precedence over historical proposals.
- One prototype job drives the build. A patient needs a nearby doctor quickly, finds a real open slot in the fictional demo schedule, selects it, and receives a saved booking reference or a clear unavailable response.
- Use fictional data only. AI extracts scheduling preferences. The booking database owns availability and confirmation. Keep the manual search path usable when AI is absent, slow, or uncertain. Route clinical questions toward a care-team handoff where the demo includes one.
- Confirm the current branch, repo and existing work before editing. Work on a task branch, preserve other changes, and keep one understandable change per PR. Root README and shared contracts are coordinated through the integration owner.
- Never commit credentials, .env.local, real patient records, or runtime database files. Commit safe example settings, schema, and fictional seed data. Hosting and external accounts are separate milestones.
- Verify the entry points actually touched and report the tests, outcomes, and limits. Reserve 'confirmed' for a saved booking. Call out simulated AI, unrun tests and unverified infrastructure.
- Update docs/CURRENT_STATE.md after a verified milestone or a founder decision. Record the commit or PR and the single next action.
