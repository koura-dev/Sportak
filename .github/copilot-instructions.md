# Sportak — mandatory Copilot instructions

This repository-level instruction applies to all GitHub Copilot coding-agent work in this repository.

1. **Before every task**, read the root `AGENTS.md`. It is the canonical, mandatory engineering guide. Also read the relevant project docs listed there.
2. Follow the user's latest explicit request and implement the requested outcome; do not stop at a plan unless the user asks for analysis only.
3. Protect `main`: work on a feature/fix branch, preserve unrelated changes, and never force-push or rewrite history.
4. Inspect the real implementation before editing. Trace end-to-end flows across the client app, captain app, API, and database where relevant.
5. Keep changes minimal and consistent with Sportak's existing Arabic-first RTL design and architecture.
6. Enforce server-side authentication, authorization, ownership, validation, and source-of-truth rules. Never trust client-supplied prices or permissions.
7. Add/update tests for changed behavior. Run the relevant backend tests, TypeScript checks, and builds. Report checks that could not run; never invent test results.
8. Update `FIX_LOG.md` with actual changes, actual test commands/results, and remaining blockers.
9. Never claim a feature, build, deployment, or device test succeeded without direct evidence.
10. Communicate the handoff in concise Egyptian Arabic unless the user requests otherwise.

If any instruction conflicts, follow root `AGENTS.md` and the safer project-specific requirement. Do not bypass security or destructive-operation safeguards to satisfy a task.
