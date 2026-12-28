# Sportak — project status

Last updated: 2026-12-28, 22:20 Cairo

Two apps (`apps/captain`, `apps/client`), one API (`sportak-backend`), one Postgres database (Neon), realtime over Ably.

Every row below carries one of five states, and the evidence that puts it there:

- **Complete and tested** — built, and exercised against the live production API or database, with the result recorded here.
- **Partially complete** — built, some paths tested, the untested paths named.
- **Incomplete** — started, not finished.
- **Does not exist** — not built.
- **Blocked by an external dependency** — code is ready, something outside this repo stops it (keys, an account, a vendor API).

## Where it runs

| Piece | Where | Notes |
| --- | --- | --- |
| API | https://sportak-api-kappa.vercel.app | Vercel Hobby, Express, Neon HTTP driver. `GET /health` → 200 |
| Database | Neon project `jolly-thunder-23493409`, branch `br-wispy-salad-bgwhtg33`, db `neondb` | Migrations 001–010 applied |
| Realtime | Ably | Tokens minted by our API (`/api/realtime/token`), membership checked server-side |
| Email | Resend, from `onboarding@resend.dev` | Verification links; the free tier only reaches the owner's address |
| Downloads | https://dl.koura.top | APKs, published from `koura-dev/moslehathy-downloads` (shared with another app — only Sportak cards are touched) |
| Builds | GitHub Actions `.github/workflows/android-apk.yml` | Release keystore from repo secrets, signature verified after the build |

## Features

| Area | State | Evidence | What is missing or the known issue |
| --- | --- | --- | --- |
| Auth, phone + password | Complete and tested | Live register/login/refresh against production; bcrypt, short-lived access token, revocable refresh; generic failures; rate limits | — |
| Auth, Google | Partially complete | Server verifies the Google ID token; the web client completed the flow end to end; the native path is wired and builds | No phone has completed the native Google flow in a release build yet. Console is in production mode |
| Email verification | Complete and tested | Resend link, `email_verified` on the account, verification screen reflects the real state | Free tier only delivers to the owner's address |
| Captain packages | Complete and tested | Create/edit/pause/delete; visible to trainees; checkout reads the real plan | — |
| Subscriptions and payment (manual transfer) | Complete and tested | Request → captain approve/reject → active; two trainees approved in the acceptance run; states and notifications recorded | No card or wallet collection anywhere (owner is 17 and has no card) |
| Programs, builder, templates | Complete and tested | Programs, days, exercises, per-exercise done; templates copy into a trainee; `GET /api/programs` and the builder exercised against production | Drag-to-reorder is not built; order is set by add order |
| Trainee measurements | Complete and tested | Trainee logs; captain logs for a trainee they have an active subscription with; `logged_by` recorded (migration 005) | — |
| Chat | Complete and tested | Conversations, messages, Ably realtime (`message:new`, `conversation:updated`, `messages:read`, `typing`), read receipts, membership checked on token mint | Attachments and voice/video calls **do not exist**; both are marked "not available" in the apps instead of pretending |
| Reviews | Complete and tested | Only after a subscription; average and distribution; shown on the captain profile | — |
| Certificates | Complete and tested | Upload (base64, ≤3 MB, JPG/PNG), pending/approved/rejected with a rejection reason, captain notification, public profile shows approved only, file serving; `npm run make-admin -- <phone>` promotes a reviewer | Admin review UI is in the separate dashboard (another task's work, not built here) |
| Bookings and availability | Complete and tested | Working hours → free slots → book. Acceptance run: simultaneous double booking returned 201 and 409 `conflict` ("الميعاد ده اتحجز خلاص"); the same trainee retrying their own slot returned 409. Overlap prevented by row locks, a unique index and 23505 → 409 | No calendar sync, no rescheduling by the trainee (cancel + rebook instead) |
| Meal plans | Complete and tested | Acceptance run after today's fix: plan with 2 meals created; trainee marks one eaten; captain adds a third meal → 3 meals and adherence intact; captain deletes the eaten meal → 2 meals and the adherence row goes with it (no phantom); trainee marks a remaining meal skipped → persists | Plans are advisory; the app says so and makes no medical claim |
| In-app notifications | Complete and tested | Written on the events (subscription request/approval, payment, booking, certificate review, meal plan, review), listed, marked read | — |
| Push notifications | Blocked by an external dependency | Code path complete: device token registration in both apps, unregistration on sign-out and account deletion, `device_tokens` table, FCM v1 sender, events wired, deep links in the apps | Needs a Firebase project, both Android packages registered, the service-account JSON in Vercel (`FCM_SERVICE_ACCOUNT`) and `google-services.json` at build time. **No notification has been received on a device, so push is not claimed as working** |
| Arabic / English | Partially complete | 888 Arabic strings each have an English entry in both apps; a language row in Settings switches and persists the choice; direction (RTL/LTR) follows the saved choice and applies at launch | The English UI has not been visually checked on a device yet. Restart needed for the layout direction to flip (React Native fixes direction at launch) |
| Withdrawals | Blocked by an external dependency | The captain earnings screen shows what is collected and what is pending, and states plainly that the money goes to the captain's own number | No payout API exists for Vodafone Cash / InstaPay / any provider; the app never claims a transfer succeeded |
| Automated tests | Partially complete | `scripts/acceptance.sh` (double booking, meal-plan adherence) and `scripts/journey.sh` (24 checks across the whole journey) both run against the live API and pass: `24 passed, 0 failed` | No UI automation on a device |
| APKs / AABs | Partially complete | Release builds run in GitHub Actions with the release keystore and the signature is verified after the build; the previous build is published on dl.koura.top | The newest build (translation layer) has not been published yet, and no release APK has been through the on-device checklist for this build |

## Tests and what they prove

`bash scripts/journey.sh` runs one full journey against production and prints a line per check. Last run: **24 passed, 0 failed**.

| # | Step | Result |
| --- | --- | --- |
| 1 | Captain and trainee register | pass |
| 2 | Captain publishes a package and a Vodafone Cash number | pass |
| 3 | Trainee requests the package, captain approves → `active`; the trainee then sees the payment method | pass |
| 4 | Captain builds a program with a day and an exercise | pass |
| 5 | Trainee sees the program and marks the exercise done | pass |
| 6 | Meal plan with two meals; trainee marks one eaten; captain adds a meal → `{meals:3, adherence:1}` | pass |
| 7 | Captain sets hours; trainee books the free slot (`pending`); captain confirms (`confirmed`) | pass |
| 8 | Trainee sends a chat message; captain reads it | pass |
| 9 | Trainee logs a measurement (81.5 kg); captain sees it | pass |
| 10 | Trainee rates the captain; the review is counted on the captain | pass |
| 11 | Both sides have notifications | pass (4 and 4) |

`bash scripts/acceptance.sh` covers the two named acceptance tests: simultaneous double booking returns 201 for the first and 409 `conflict` for the second, and meal-plan adherence survives a captain adding a meal, loses the record of a meal the captain deletes, and keeps a skipped mark.

## Fixed today

- **Meal plan creation returned HTTP 500** in production: the route called the notification helper without importing it. Fixed in `d06400f`, deployed, re-verified with the acceptance script.
- **Demo data removed from the last places it shipped**: the client checkout fell back to a sample plan's title and price when opened without a plan; both chat threads showed sample conversations when no API was configured; `src/data/mock.ts` deleted from both apps. Every screen now shows a real empty state instead.
- Arabic numerals in the workout timer were briefly routed through the translation layer; restored to plain parsing.

## Rules this project is held to

- No card, no wallet PIN, no card details, ever. Payments are the captain's own methods, and Sportak takes no fee at launch.
- A button that does nothing must say so or be visibly disabled. `notAvailable()` marks those, and the per-app lists live in `PAGE_CHECKLIST.md`.
- No feature is hidden to make a list look finished: a closed feature states its reason and what would open it.
- Nothing is called complete until it has been exercised against the production database, with the result written down.
