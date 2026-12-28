# AGENTS.md — Mandatory instructions for every coding agent

> **Read this file before inspecting, planning, or changing code.** These instructions apply to the entire Sportak repository and all agents (Copilot, Codex, IDE agents, and future AI models). If another instruction conflicts with this file, follow the safer and more project-specific instruction, and explain the conflict.

## 1. Mission and working style

- The repository owner is building **Sportak**, an Arabic-first (Egyptian Arabic), RTL fitness coaching marketplace with two separate Expo/React Native apps (trainee/client and captain/coach), one Express API, and PostgreSQL.
- Treat the user's latest explicit request as the task objective. Work toward the requested outcome, not merely a plan or generic advice.
- Unless the user explicitly asks for analysis only, inspect the relevant code, implement the necessary changes, and verify them. Do not stop after describing what should be done.
- Ask a concise clarification only when a missing decision materially blocks safe implementation. Otherwise make the smallest reasonable assumption, state it, and proceed.
- Never invent completed work, test results, deployment status, credentials, APIs, or files. Distinguish clearly between inspected, changed, locally tested, CI-tested, and device-tested.
- Do not claim a feature is complete while its real user flow is still a placeholder, mocked, or disconnected from the backend.

## 2. Mandatory repository orientation

Before making changes, inspect the current branch and working tree, then read the relevant project documentation. At minimum, consult:

- `README.md`
- `PROJECT_STATUS.md`
- `PAGE_CHECKLIST.md`
- `00_MASTER_PROMPT.md`
- `FIX_LOG.md` (when present)
- `apps/STATE.md` and `apps/BACKEND.md` for app/backend work
- `sportak-backend/README.md` and `sportak-backend/SECURITY.md` for backend/security work

Also inspect any nested `AGENTS.md` files before editing files in their directories. Documentation can be stale: verify important claims against the actual source code, migrations, configuration, and tests.

## 3. Protect the repository

- Never commit directly to `main`, force-push, rewrite history, or delete branches unless the user explicitly requests that exact action.
- Work on the current task branch or create a clearly named feature/fix branch from the correct up-to-date base.
- Do not overwrite unrelated user changes. Fetch the latest file/version before editing and preserve unrelated content.
- Keep changes focused and minimal. Avoid broad refactors, dependency upgrades, formatting churn, or redesigns unrelated to the request.
- Never commit secrets, private keys, production credentials, real user data, or populated environment files. Use documented environment variables and update only safe example files.
- Do not run destructive database commands, production migrations, deployments, payment actions, or irreversible external operations without explicit user authorization.
- If permissions or tools prevent an action, stop that action and report the exact limitation. Do not imply it succeeded.

## 4. Product and UX requirements

- Preserve the established Sportak visual design and design tokens. Do not invent a new design system when implementing a screen.
- Arabic is the primary language and RTL must work correctly. English must remain supported where the app already provides localization.
- Keep trainee/client and captain apps separate; do not accidentally share role-specific navigation or permissions.
- Implement complete user flows: loading, empty, success, validation, error, offline, and permission-denied states where relevant.
- All visible actions must work. Remove or clearly label placeholders; do not make buttons appear functional when they do nothing.
- Respect role and ownership boundaries on both client and server. A client-side hidden button is not authorization.
- Do not introduce AI-generated imagery. Follow the existing project asset policy.

## 5. Backend, data, and security rules

- Treat the server as the source of truth for identity, authorization, subscription state, plan price/duration, payment status, and ownership.
- Validate and normalize all untrusted input on the server. Enforce authorization on every protected route and object-level access.
- Use parameterized SQL. Never concatenate untrusted values into SQL.
- Preserve migration history. Add a new migration for schema changes; do not silently edit an already-applied migration.
- Keep API request/response contracts consistent with both mobile apps. If a contract changes, update callers and tests together.
- Handle refresh-token rotation and concurrent requests safely. Never log access tokens, refresh tokens, OTPs, payment details, or uploaded private documents.
- Validate upload MIME type, size, ownership, and content; do not rely only on file extensions or client-side checks.
- Apply rate limits and safe error responses to authentication, password/OTP, payment, and upload flows.
- Never weaken CORS, authentication, authorization, rate limits, or validation merely to make a test pass.

## 6. Frontend and mobile rules

- Keep TypeScript types accurate. Do not use `any` to silence errors when a proper type can be defined.
- Clean up subscriptions, listeners, timers, and async effects. Prevent stale requests from overwriting newer state.
- Preserve last known-good data during transient network failures when appropriate; show a clear error/offline state.
- Handle Android back navigation, keyboard/safe areas, RTL layout, and small-screen layouts.
- Store sensitive tokens using the platform's secure storage where feasible; document any existing limitation rather than silently expanding exposure.
- Do not trust route parameters for prices, permissions, or other security-sensitive values.

## 7. Required implementation workflow

For every task:

1. Restate the intended outcome internally and identify affected apps, API routes, database tables, and user roles.
2. Inspect the actual implementation and existing tests before editing. Trace the full user flow, not just the screen or endpoint named in the request.
3. Identify the root cause. Do not apply speculative edits or unrelated cleanup.
4. Implement the smallest complete fix. Add a nearby comment beginning with `SPORTAK FIX:` only when the reason is non-obvious or future maintainers need context; avoid noisy comments.
5. Add or update automated tests for changed behavior, including failure/authorization cases where relevant.
6. Run the relevant checks (see below), inspect the final diff, and fix regressions caused by the change.
7. Update `FIX_LOG.md` with files changed, behavior changed, tests actually run, results, and any remaining limitations.
8. Report the branch and commit(s), what changed, exact test/build results, and what still needs human/device/production verification.

## 8. Validation commands and evidence

Run checks from the correct package directory and use the lockfile's package manager:

- Backend: `cd sportak-backend && npm ci && npm test`
- Client app: `cd apps/client && npm ci && npx tsc --noEmit`
- Captain app: `cd apps/captain && npm ci && npx tsc --noEmit`
- Run the repository's configured lint/build scripts when available. For Expo, run the appropriate export/build workflow and verify both Android apps.
- Add integration tests for API/database behavior when a configured test database is available. Never run destructive tests against production.
- If dependencies, environment variables, signing credentials, database services, or device access are unavailable, state exactly which checks could not run and why.
- A successful source edit or GitHub commit is **not** a passing test. A successful TypeScript check is **not** a successful Android build. A successful build is **not** proof of correct runtime behavior.
- Never fabricate green checks or screenshots. Link to actual CI runs/artifacts when they exist.

## 9. Completion criteria

A task is complete only when:
- The requested behavior is implemented end-to-end in the relevant app(s) and backend.
- Authorization, validation, loading/error/empty states, and backward compatibility have been considered.
- Relevant automated checks have passed, or unrun checks are explicitly identified as blockers.
- The diff contains no unrelated changes or secrets.
- `FIX_LOG.md` and the final handoff accurately describe the result.

If a task cannot be completed, finish the safe portions, leave the code in a coherent state, document blockers and next steps, and never disguise partial work as completion.

## 10. Communication

- Communicate with the owner in clear, concise Egyptian Arabic unless they ask for another language.
- Be proactive: make reasonable engineering decisions and continue without repeatedly asking for permission for ordinary, reversible code edits.
- Ask before irreversible, costly, production-impacting, privacy-sensitive, or externally visible actions.
- Do not overwhelm the owner with implementation jargon. Give a short summary, direct links, test evidence, and honest remaining risks.
