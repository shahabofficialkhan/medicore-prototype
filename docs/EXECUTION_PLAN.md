# Original prototype execution plan

This plan records the initial sprint. See the [current state](CURRENT_STATE.md) for delivered work and the [DBMS team plan](DBMS_TEAM_PLAN.md) for the semester project. Hosting remains a separate decision.

The original plan assumed a private `medicore-prototype` repository. GitHub listed the repository as public on 12 December 2026. Treat branches and pull requests as public. The integration branch is `main`. Shahab owns pairing, acceptance and merges. One friend can take the independent patient UI task using the agreed sample responses. Codex implements the booking and intake work in focused tasks. Argon reviews a concrete diff for correctness and demo readiness.

| Order | Milestone | Owner | Finish line |
| --- | --- | --- | --- |
| 1 | Repo and development environment | Shahab + Codex | Private repo, root instructions, agreed API shapes, starter app and reproducible local check |
| 2 | Independent prototype work | Shahab + Codex, one friend in parallel | Backend schedule/booking and patient UI with sample responses. Once the API shape is stable, add AI intake with manual fallback |
| 3 | Integration and review | Shahab, with Argon reviewing the exact commit | Stable UI and SQLite workflow. Booking/retry/concurrency and fallback checks are recorded |
| 4 | Demo handoff | Shahab | Deck, video and required submission fields are verified while signed out |
| 5 | DigitalOcean hosting when appropriate | Shahab + Codex | A verified deploy target, isolated app/data storage, deploy and rollback steps, and a live smoke test |

## GitHub branches

- `chore/project-bootstrap` holds the documented starter milestone.
- `feat/patient-ui` is the friend's independent UI task.
- `feat/booking-core` and `feat/ai-intake` are focused implementation tasks for Shahab/Codex.
- Start each branch from the current `main`, commit small changes, push the branch, and open a PR to `main`. Include the behavior and tests. Shahab decides what to merge. Use the existing branching conventions if an established target repo already has them.

## Development and hosting

For a new app, use a single Next.js TypeScript server and Node 24 with SQLite for the seeded demo. The project runs locally before hosting. Keep runtime database files out of Git. Use an existing suitable DigitalOcean Droplet if Shahab confirms access and availability. Store SQLite outside release directories so deployments preserve it. A single application instance is enough for the prototype. Identify hosts, ports, TLS, existing workloads, access and rollback before deployment and keep the data fictional. A verified local recording is available for the pitch while hosting is pending.

DigitalOcean App Platform has an ephemeral local filesystem, so it is unsuitable for persistent SQLite storage across redeployments. If the active subscription turns out to be App Platform only, propose a suitable persistent data option in a separate hosting decision. Verify resource costs before opening new billable infrastructure. [DigitalOcean storage docs](https://docs.digitalocean.com/products/app-platform/how-to/store-data/).
