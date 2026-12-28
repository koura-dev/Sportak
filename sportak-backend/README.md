# Sportak backend

Standalone API for the two Sportak apps (captain + client). Node.js + Express, PostgreSQL,
own auth (bcrypt + JWT access/refresh), Socket.IO for realtime chat. No third-party auth
service and no database credentials in the apps.

```
sportak-backend/
  src/
    server.js            HTTP + Socket.IO bootstrap
    app.js               Express app, security middleware, route mounting
    config.js            environment parsing
    db/                  pool, migration runner, seed, migrations/*.sql
    auth/                bcrypt helpers, JWT issuing/rotation, middleware
    routes/              auth, me, captains, plans, subscriptions, sessions,
                         programs, progress, chat, reviews, misc
    realtime/chat.js     Socket.IO auth + message events
    lib/                 errors, validation, serialisation, chat helpers
  test/                  integration tests against a real Postgres
```

## Run it locally

```bash
cd sportak-backend
cp .env.example .env          # fill DATABASE_URL + the two JWT secrets
npm install
npm run setup                 # migrations + demo seed
npm start                     # http://localhost:4000
```

`npm run setup` is `migrate` then `seed`. Both are idempotent: migrations are recorded in
`schema_migrations`, and the seed refuses to run twice unless you pass `--force`.

You need a Postgres 13+ database. Locally that is usually:

```bash
createdb sportak
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sportak
```

On a hosted Postgres (Neon, Render, Supabase) set `DATABASE_SSL=true` and put the full
connection string — including `?sslmode=require` — in `DATABASE_URL`.

### Demo accounts (from the seed)

| role    | phone       | email               | password     |
|---------|-------------|---------------------|--------------|
| captain | 01000000001 | ahmed@sportak.app   | `Sportak123!` |
| trainee | 01000000002 | mahmoud@sportak.app | `Sportak123!` |

Login accepts either the phone number or the email. Change `SEED_PASSWORD` before seeding
anything that is not throwaway.

## Tests

```bash
DATABASE_URL=postgresql://postgres@127.0.0.1:5432/sportak_test npm test
```

The suite migrates and seeds an empty database, starts the API on a random port and runs
the flows end to end: registration and login, token rotation, discovery, subscribing and
captain approval, reviews and rating recalculation, programs, progress, sessions, chat with
read receipts, notifications, the captain dashboard, Google token rejection, login
throttling, security headers and Socket.IO authentication. Point `DATABASE_URL` at a
throwaway database — the tests create users and data.

## Auth

- Passwords: bcrypt (10 rounds). `password_hash` is never selected into a response.
- Access token: JWT, 15 minutes, `Authorization: Bearer <token>`.
- Refresh token: JWT with a `jti`, 30 days, stored **hashed** in `refresh_tokens`. Every
  refresh rotates the pair and revokes the old one; reuse of a revoked token is rejected.
- Login identifier: phone or email. Phone numbers are normalised to `01xxxxxxxxx`, so
  `+201000000001`, `0020…` and `2010…` all resolve to the same account.
- Google: `POST /api/auth/google` with a Google ID token. The token is verified on the
  server against `GOOGLE_CLIENT_ID` / `GOOGLE_ANDROID_CLIENT_IDS`; the account is matched by
  Google subject id, or linked by verified email. The app never sends a user id.
- `POST /api/auth/logout` revokes one refresh token, `logout-all` revokes every session.

## Endpoints

All responses are JSON. Errors are `{ "error": { "code", "message" } }` with a matching
HTTP status.

| method | path | who |
|---|---|---|
| POST | `/api/auth/register` | anyone |
| POST | `/api/auth/login` | anyone |
| POST | `/api/auth/google` | anyone |
| POST | `/api/auth/refresh` | anyone with a refresh token |
| POST | `/api/auth/logout`, `/api/auth/logout-all` | signed in |
| GET/PATCH/DELETE | `/api/me` | signed in |
| POST | `/api/me/password` | signed in |
| GET | `/api/captains?q=&sport=&minPrice=&maxPrice=&verified=&sort=&page=` | anyone |
| GET | `/api/captains/:id` | anyone (profile + plans + reviews) |
| PATCH | `/api/captains/me` | captain |
| GET | `/api/captains/me/trainees` | captain |
| GET | `/api/captains/me/dashboard` | captain |
| GET/POST/PATCH/DELETE | `/api/plans` | captain (list is public) |
| POST | `/api/subscriptions` | trainee |
| GET | `/api/subscriptions`, `/api/subscriptions/:id` | both sides |
| POST | `/api/subscriptions/:id/approve\|reject` | captain |
| POST | `/api/subscriptions/:id/cancel` | trainee |
| GET/POST/PATCH/DELETE | `/api/sessions` | both sides |
| GET/POST/PATCH/DELETE | `/api/programs` | captain writes, trainee reads |
| POST | `/api/programs/:id/days` | captain |
| POST | `/api/workout-days/:id/exercises` | captain |
| PATCH | `/api/program-exercises/:id` | both (trainee ticks `completed`) |
| GET/POST/DELETE | `/api/progress` | trainee writes, their captain reads |
| GET/POST | `/api/conversations` | both |
| GET/POST | `/api/conversations/:id/messages` | participants only |
| POST | `/api/conversations/:id/read` | participants only |
| GET/POST/PATCH | `/api/reviews` | trainee writes after subscribing |
| GET/POST/DELETE | `/api/favorites` | trainee |
| GET/POST | `/api/notifications`, `/api/notifications/:id/read` | signed in |
| POST | `/api/reports` | signed in |
| GET | `/api/exercises` | anyone |
| GET | `/api/config` | anyone (manual transfer numbers) |
| GET | `/health` | anyone |

## Realtime chat

Socket.IO on the same port as the API.

```js
const socket = io(API_URL, { auth: { token: accessToken } });
socket.emit('conversation:join', { conversationId }, (ack) => {});
socket.on('message:new', (message) => {});
socket.emit('message:send', { conversationId, text }, (ack) => {});
socket.emit('message:read', { conversationId });
socket.on('typing', ({ conversationId, userId, isTyping }) => {});
```

The handshake is verified with the same access token. A socket can only join a room for a
conversation it is part of; messages are written through the same helper as the REST route,
so authorisation is identical on both paths.

## Deploying on free tiers

1. **Database — Neon** (free): create a project, copy the pooled connection string into
   `DATABASE_URL`, set `DATABASE_SSL=true`. Free Neon suspends the compute after a few
   minutes idle, so the first request after a pause takes a second or two. Run
   `npm run migrate` once against it (locally, pointing at the Neon URL).
2. **API — Render** (free web service): build `npm install`, start `npm start`, set the same
   environment variables, and set `CORS_ORIGIN` to your web origins. Render's free instances
   sleep after ~15 minutes of inactivity and cold-start in ~30–60 s, and the free Postgres
   they offer expires — use Neon for the database. `render.yaml` in this folder is a starting
   point.
3. **HTTPS only.** Both hosts terminate TLS for you; never point the apps at `http://` except
   at a LAN address during development.

Free tiers are fine for a demo and for the first few users. They are not enough for real
traffic: no backups, sleeping instances and no SLA.

## Google sign-in credentials

- Google Cloud project: **sportak** (project id `grounded-vista-519114-v4`), on mohmedkoura400@gmail.com.
- OAuth consent screen: External, in testing mode. Only the test users listed there can sign in
  until the app is published.
- Web client id (the backend audience, and the `webClientId` the apps pass to Google):
  `403919180497-mnh9gbnou0r529e6q883iv30d2ev6ih8.apps.googleusercontent.com`
- Android clients, created against the SHA-1 of the EAS keystore that signs the APKs:
  - `com.sportak.captain` — SHA-1 `43:85:33:90:9F:F3:18:BB:46:E1:BA:B8:BA:8A:4B:AC:48:66:50:C1`
    → `403919180497-n4hn045msepk8n026757c6634hk944jk.apps.googleusercontent.com`
  - `com.sportak.client` — SHA-1 `C0:C4:3E:9F:68:80:DD:44:46:88:8A:1D:D4:03:77:6F:11:41:7C:53`
    → `403919180497-v0sdqnj7nfmv07j1748kmdjf4jnoaejg.apps.googleusercontent.com`
- Release keystore for the GitHub Actions builds (the app's identity for life — every update and
  every AppGallery upload must be signed with this same keystore):
  - file `sportak-release.jks`, alias `sportak`
  - SHA-1 `59:B7:A4:F3:ED:B9:31:55:18:7E:4C:9E:23:48:52:E5:48:BC:F3:5D`
  - SHA-256 `5B:13:0B:42:1E:E2:3C:8D:44:4D:15:99:4F:4D:33:0C:FE:1E:71:14:9E:FA:4B:A7:19:66:AD:BB:FC:BA:C1:A0`
  - GitHub Actions fingerprint `59:B7:A4:F3:ED:B9:31:55:18:7E:4C:9E:23:48:52:E5:48:BC:F3:5D`:
    - `com.sportak.captain` → `403919180497-8dl3hr43gfl9s7ju8csh01p8l43vl1h0.apps.googleusercontent.com`
    - `com.sportak.client` → `403919180497-oap0mpv7320m97g8vkpvk0ednq09pcb8.apps.googleusercontent.com`
  - the keystore and its passwords are backed up in the user's vault; the CI job reads them from
    the repository secrets `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`,
    `KEY_PASSWORD`. They are never committed.
  - Android OAuth clients must exist for this fingerprint for `com.sportak.captain` and
    `com.sportak.client`, in addition to the EAS fingerprints above.
- The consent screen is published (In production), so any Google account can sign in; no
  test-user list and no verification review, because only email, profile and openid are used.

The client secret is not used: the backend verifies ID tokens, it never exchanges a code.

## Connecting the apps

Both apps read one value: `EXPO_PUBLIC_API_URL`. That is the only server detail that ships
in the APK — no database URL, no secrets.

```bash
EXPO_PUBLIC_API_URL=https://your-api.onrender.com npx expo prebuild  # or set it in eas.json
```

See `../apps/BACKEND.md` for the data layer and which screens are wired.
