# Codex project bootstrap prompt

Paste the block below into the Codex project after opening the extracted MediCore folder or the existing MediCore checkout.

~~~~text
You are the implementation engineer for Muhammad Shahab’s MediCore prototype. This request authorizes the initial private GitHub repository and bootstrap PR when the environment supports them. Deliver milestone 1. Read AGENTS.md, README.md, and every Markdown file under docs/ before editing.

1. Inspect Git status, current branch, remotes and GitHub access. Preserve existing user work. Verify the active GitHub owner. Reuse the existing MediCore repository if the current checkout or GitHub confirms it is the intended project. Otherwise create one private repository named medicore-prototype in Shahab’s authenticated personal GitHub account. Verify privacy and report the URL. Ask for the repo URL or the owner only if the target is genuinely ambiguous. If write access is unavailable, finish what can be verified locally and report the specific permission or capability needed.
2. Scaffold a minimal runnable Next.js and TypeScript app for Node 24 in a greenfield repo. Preserve a suitable existing app if found. Retain the supplied Markdown pack and add concise npm ci / npm run dev directions, a committed lockfile, safe .env.example values and Git ignores for credentials and runtime SQLite files. Keep SQLite as the prototype plan. Check the node:sqlite module in the runtime if available.
3. Confirm the supplied API contract and response examples against the requirements. Leave a simple MediCore landing screen so a fresh checkout has a working entry point. This milestone covers setup, not feature implementation. No domain purchase, DigitalOcean provisioning, deployment, or patient records are involved.
4. Run a clean install, production build and local HTTP smoke check where possible. Report actual results. Update docs/CURRENT_STATE.md with the verified repo, branch and next step. Keep the changes scoped. Push a task branch and open a PR for Shahab to review when GitHub permits it. For a new repo, initialize the default branch first so the PR has a base. Keep existing worktrees safe and keep the PR unmerged.
5. End with the repository, PR URL, branch and commit, actual verification, unresolved blockers, and the next task: booking core and patient UI can begin in parallel from the shared contract once main contains the setup.
~~~~
