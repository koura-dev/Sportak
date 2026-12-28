# Security notes

What is implemented, and what to change before this is public.

## Implemented

| area | how |
|---|---|
| Password storage | bcrypt, 10 rounds (`bcryptjs`). Plain passwords are never logged; request bodies are not logged. |
| Tokens | 15-minute JWT access token; 30-day refresh token stored only as a SHA-256 hash, rotated on every use, revocable per session (`logout`) or all at once (`logout-all`). Secrets come from `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` and the server refuses to boot in production with the development defaults. |
| Authorisation | Every route re-checks ownership on the server from the token's `sub`. Captains only reach their own trainees (active subscription required for progress and sessions); trainees only reach their own data. Covered by tests with separate accounts, not by inspection. |
| SQL | Parameterised queries only (`$1`, `$2`, …). No string-built SQL anywhere; dynamic fragments are limited to fixed column names from a whitelist. |
| Input | Every body field is trimmed, length-capped and type-checked; UUIDs are validated; JSON bodies are capped at 256 KB; numbers are range-checked. |
| Brute force | `/api/auth/*` is rate limited per IP + identifier (20 failures per 15 minutes by default) and the API overall at 300 requests/minute per IP. Failed logins return one generic message for both "no such account" and "wrong password", and a bcrypt comparison always runs so the timing does not reveal whether an account exists. |
| Headers | `helmet`: `X-Content-Type-Options`, `X-Frame-Options`, HSTS, `Referrer-Policy: no-referrer`, `X-Powered-By` removed. |
| CORS | Allow-list from `CORS_ORIGIN`. A wildcard is allowed only outside production; the server refuses to start in production with `CORS_ORIGIN=*`. |
| Realtime | Socket.IO handshake verified with the access token; rooms are per conversation and membership is checked before joining. |
| Secrets in the app | Only `EXPO_PUBLIC_API_URL` ships in the APK. No database URL, JWT secret or service key is ever put in the app bundle. |
| Google | The ID token is verified server-side against Google's keys with the expected audience. A user id sent by the client is never trusted. |

## Before going public

1. **Rotate the demo password.** The demo accounts exist only for a local seed, and the seed now
   requires `SEED_PASSWORD` to be set — there is no default value. Delete or re-password them
   (`npm run seed` on an empty database with your own `SEED_PASSWORD`, then change the password
   from the app) before anyone real signs up.
2. **Set real secrets.** `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   twice, once for each JWT secret. Never commit `.env`.
3. **HTTPS everywhere.** Terminate TLS at the host, force HTTPS, and keep HSTS on. Point the
   apps at the `https://` URL only.
4. **Restrict CORS** to the real web origins (Expo web build, admin page). Mobile apps do not
   need CORS.
5. **Database access.** Use a dedicated role that owns only the app schema, enable TLS, and
   take backups. Free tiers often have none.
6. **Add what a paid launch needs:** email/phone verification for new accounts, password
   reset, audit logging for admin actions, and a real payment provider instead of manual
   Vodafone Cash/InstaPay receipts.
7. **File uploads.** Receipts are stored as URLs today, so the API never accepts binaries. If
   you add uploads, cap the size, validate the MIME type from the bytes, store outside the
   database and serve through signed URLs.
8. **Token storage in the app.** Expo SecureStore is the right home for the refresh token on
   a real device; AsyncStorage is readable by anything with device access.
