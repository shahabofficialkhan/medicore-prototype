# MediCore AI project pack

**Working name:** MediCore. **Owner:** Muhammad Shahab (Shahabii). **Current milestone:** AIdea by InvoZone prototype.

Use one private GitHub repository for the source and current decisions. Open it as a Codex project for implementation and as an Antigravity project for review. A Gemini Gem is optional for product or pitch feedback. Review a specific commit or PR in Antigravity, ideally in a separate worktree.

| File | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Root instructions for Codex and other coding agents |
| [AI_KNOWLEDGE.md](docs/AI_KNOWLEDGE.md) | Product history, founder intent, roadmap, evidence, and sources |
| [PROTOTYPE_REQUIREMENTS.md](docs/PROTOTYPE_REQUIREMENTS.md) | Authoritative scope and acceptance checks for this prototype |
| [API_CONTRACT.md](docs/API_CONTRACT.md) | Proposed shared interface to confirm at bootstrap |
| [EXECUTION_PLAN.md](docs/EXECUTION_PLAN.md) | GitHub workflow, milestone order, ownership, and hosting plan |
| [CURRENT_STATE.md](docs/CURRENT_STATE.md) | Decisions, verified progress, and next step |
| [CODEX_SETUP.md](prompts/CODEX_SETUP.md) | Paste-ready prompt for repo/bootstrap milestone |
| [GEMINI_REVIEW.md](prompts/GEMINI_REVIEW.md) | Paste-ready instructions and first Argon review request |

## Setup from a Mac

1. Extract this pack and open its folder in Codex as the MediCore project. If you already have a MediCore checkout, use that project folder and copy the pack files there without overwriting existing work. Keep one canonical copy under version control.
2. Paste [the Codex prompt](prompts/CODEX_SETUP.md) into the project. Codex verifies the GitHub target, prepares the bootstrap, and opens a PR when the session has write access. Open the resulting PR and merge it after the checks pass.
3. In Antigravity choose **New Project → Add Folder** and select the same repo or a dedicated checkout. Use an isolated worktree for review if available. Choose **Gemini 4 Argon** if it appears in your model selector. Paste the instructions and give it the PR link or exact commit.
4. For a Gemini web Gem, choose **Gems → New Gem**, name it **MediCore Review Engineer**, paste the reviewer instructions, then add AI_KNOWLEDGE.md and PROTOTYPE_REQUIREMENTS.md under Knowledge. Add API_CONTRACT.md for technical review. Paste file text if your file picker rejects the extension. Give the Gem the current PR diff or relevant files when asking for code review.

Project setup docs: [Codex repository instructions](https://developers.openai.com/codex/guides/agents-md), [Antigravity projects](https://antigravity.google/docs/ide-getting-started), [Antigravity models](https://antigravity.google/docs/models), [Gemini Gems](https://support.google.com/gemini/answer/15146780?hl=en).

## Local starter app

Requires Node 24 or later. The current app is only the Milestone 1 landing screen; it contains no real patient data, live AI, or booking implementation.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For a production check, run `npm run build`, then `npm start`.

`npm ci` uses the committed lockfile. Copy `.env.example` only when a later feature needs local configuration; do not commit `.env.local`, credentials, or runtime SQLite files.
