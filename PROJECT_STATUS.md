# Sportak — project status

Last updated: 2026-12-28 (evening, Cairo)

Two apps in one repo (`apps/captain`, `apps/client`), one API (`sportak-backend`), one Postgres database (Neon), realtime over Ably.

## Where it runs

| Piece | Where | Notes |
| --- | --- | --- |
| API | https://sportak-api-kappa.vercel.app | Vercel Hobby, Express, Neon HTTP driver |
| Database | Neon, project `sportak`, branch `production`, database `neondb` | Migrations 001–006 applied |
| Realtime | Ably app `sportak` | Tokens minted by our API (`/api/realtime/token`), membership checked server-side |
| Email | Resend, from `onboarding@resend.dev` | Verification links; only the owner's address is reachable on the free tier |
| Downloads | https://dl.koura.top | APKs, published from `koura-dev/moslehathy-downloads` |
| Builds | GitHub Actions `.github/workflows/android-apk.yml` | Release keystore from repo secrets, signature verified after build |

## State of the features

Legend: **done** = built and exercised against the live API; **partial** = built, some path untested; **open** = not built.

| Area | State | What is real | What is missing |
| --- | --- | --- | --- |
| Auth (password) | done | bcrypt hashes, short-lived JWT + revocable refresh, generic failures, rate limits | — |
| Auth (Google) | partial | Server verifies the ID token; web client proven end to end; native path wired | No phone has completed the native flow yet |
| Email verification | done | Resend link, verified state on the account | — |
| Captain packages | done | Create, edit, pause, delete; visible to trainees; checkout uses the real plan | — |
| Subscriptions and payments | done | Request, transfer proof, captain approve/reject, states, notifications | No payout/withdrawal integration exists (see below) |
| Programs | done | Programs, days, exercises, per-exercise completion | — |
| Trainee measurements | done | Trainee logs; captain logs for their own trainee; `logged_by` recorded | — |
| Chat | done | Conversations, messages, Ably realtime, read receipts | Attachments and calls not built (needs storage and telephony) |
| Reviews | done | Only after a subscription; average and distribution | — |
| Certificates | partial | Upload (base64, ≤3 MB), pending/approved/rejected, rejection note, captain notification, public profile shows approved only, admin review endpoints, file serving | Captain UI upload not wired yet; admin review UI lives in the separate dashboard |
| Bookings and availability | open | — | Working hours, availability, booking, overlap prevention, confirm/cancel, history |
| Meal plans | open | — | Plan builder, meals, items, trainee view, adherence |
| Notifications (in-app) | done | Stored, listed, marked read | — |
| Push notifications | open | — | Device token registration, storage, server sends, deep links; needs a Firebase project and keys the user owns |
| Arabic / English | open | Arabic throughout | English strings, language switch, RTL/LTR handling |
| Automated tests | partial | `npm test` runs node:test suites for auth and the main API journeys | Needs the trainee → captain journey end to end and UI tests (no device automation here) |

## External blockers (each needs the user or an account he owns)

1. **Firebase / FCM project** — push notifications cannot be delivered without `google-services.json`, an FCM server key and the sender ID. Code path can be built and left keyed off env.
2. **Apple developer account + a Mac** — iOS builds are impossible in this environment.
3. **Payout / withdrawal integration** — there is no public API that lets a third party push money to a Vodafone Cash, Orange Cash, Etisalat Cash or InstaPay wallet on a free tier. Money moves directly between the trainee and the captain's own wallet today; the app records it and never claims a transfer happened.
4. **Play Store publishing** — needs a Play Console account and the $25 fee.
5. **Resend production sending** — the free account only delivers to the owner's address until a domain is verified.

## Honest limits

- APKs are direct installs, signed with the release keystore (SHA-1 `59:B7:A4:F3:ED:B9:31:55:18:7E:4C:9E:23:48:52:E5:48:BC:F3:5D`).
- Chat has been proven between two API clients and over Ably, not yet between two physical phones.
- No UI automation runs here; every screen was verified by reading the built bundle and exercising the API it calls.

## Deploy steps

1. `cd sportak-backend && npm run migrate` (or apply the SQL in `src/db/migrations` in order).
2. `npx vercel@latest deploy --prod --token <token>` from `sportak-backend`.
3. Apps: push to `sportak-backend`; GitHub Actions builds both APKs with the release keystore.
4. Copy the two APKs into `koura-dev/moslehathy-downloads`, run `python3 make_site.py`, push; Pages publishes to dl.koura.top.

## Admin dashboard (web) — added 2026-12-28 night

Live at **https://sportak-api-kappa.vercel.app/admin** — served by the same Vercel
deployment as the API, so it is same-origin and needs no separate project.

- **Identity:** staff accounts live in `admin_users` with a role from `admin_roles`
  (owner, admin, support, finance, moderator + custom). A staff session is a
  separate JWT (audience `sportak-admin`, 12h). The role and its permissions are
  re-read from the database on every request, so revoking a permission takes
  effect immediately. `*` is the owner wildcard. Nothing uses a shared secret.
- **Audit:** every mutating admin endpoint writes a row to `admin_audit_log`
  (who, role, action, entity, summary, details, IP, user agent).
- **Data:** migration `007_admin_platform.sql` (roles, staff, audit, sports,
  specialisations, content pages, complaint columns, content reports, captain
  verification state, review moderation, payment review states, availability,
  device tokens, no-double-booking guard). Applied to the Neon `production` branch.
- **Push:** full FCM HTTP v1 code path (`src/lib/push.js`) plus `POST /api/devices`
  for the apps to register a token. **Blocked externally:** it needs a Firebase
  service account in `FCM_SERVICE_ACCOUNT`; until then `GET /api/admin/settings`
  and the notifications page report push as not configured and only in-app
  notifications are sent.

### Verified live (owner session, real database)

| Endpoint | Result |
| --- | --- |
| GET /api/admin/overview | 200, real counts (13 trainees, 11 captains, 9 active subs, 3 certificates pending) |
| GET /api/admin/trainees, /captains | 200 with rows |
| GET /api/admin/certificates | 200, 4 rows |
| GET /api/admin/catalog | 200, 10 sports |
| GET /api/admin/plans, /subscriptions, /payments, /bookings | 200 with rows |
| GET /api/admin/meal-plans | 200, 3 rows |
| GET /api/admin/reviews, /notifications, /content | 200 with rows |
| GET /api/admin/staff, /permissions | 200 (1 staff, 18 permission groups) |
| GET /api/admin/stats, /settings, /audit | 200 |
| GET /api/admin/* without a token | 401 |
| GET /admin | 200, dashboard renders in Arabic RTL with real numbers |

### Not yet verified (open)

- No admin **write** has been exercised against the live database yet: captain
  approval, certificate review, payment confirm/reject, subscription status,
  plan edit, catalogue create/edit, complaint reply, review moderation,
  notification broadcast, content save, staff/role creation, CSV export.
- A **limited role** (support/finance/moderator) has not signed in yet, so
  "each role only reaches what it allows" is enforced in code but not proven by
  a test.
- **English** side of the dashboard has not been clicked through; only Arabic RTL
  has been seen on screen.
- Dashboard revenue bar chart x-axis labels overlap on narrow widths.
