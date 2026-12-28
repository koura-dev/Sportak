# SPORTAK Fix Log

Branch: `fix/sportak-frontend-backend-stability`
Base commit: `2e430e1b9d441a9bdce2e66a42bab04408a64e24`

This log is for the next developer/model. It records only changes actually committed to this branch.

## Changes made

### Frontend — client app
- `apps/client/App.tsx`: added the missing imports for `registerPush`, `LanguageProvider`, `applyDirection`, `loadLang`, and `useLang`. The startup effects and component tree already referenced these APIs; the module exports were confirmed in `src/i18n/index.tsx`.
- `apps/client/App.tsx`, `src/navigation/RootNavigator.tsx`, `src/navigation/TabBar.tsx`: renamed the Explore bottom-tab route from `Subscriptions` to `Explore`. This removes the same-name ambiguity with the separate stack-level `Subscriptions` screen and updates screenshot route matching and tab icon lookup.
- `src/screens/bookings.tsx`, `payment_pending.tsx`, `subscription_done.tsx`: changed Chat navigation to target the nested tab route (`Tabs` -> `Chat`).

### Frontend — client and captain API/data layers
- `apps/client/src/data/api.ts` and `apps/captain/src/data/api.ts`: added `PUT` to the request method union because each API client exposes `api.put`; serialized concurrent token refresh attempts through one shared promise to avoid rotating the same refresh token multiple times.
- `apps/client/src/data/useApi.ts` and `apps/captain/src/data/useApi.ts`: request sequence guards now prevent stale requests from overwriting newer results and invalidate in-flight work on effect cleanup. A failed refresh keeps the last successful data instead of replacing it with demo fallback data.

### Backend
- `sportak-backend/src/app.js`: added bounded, route-scoped JSON parser limits before the global 256kb parser: 2.1mb for subscriptions (manual payment receipt data URLs have a 2,000,000-character server limit) and 4mb for certificates (the certificate router already allows 3mb files). The default 256kb limit remains for all other API routes.

## Validation status

- GitHub confirmed each file write and returned a commit SHA.
- Static source inspection only. No local install/build/typecheck, automated test suite, emulator run, live API request, or database-backed test was executed in this environment.
- Backend has an existing `npm test` script (`node --test test/*.test.js`); run it from `sportak-backend` in a configured environment.
- Both Expo apps currently expose start/export scripts but no typecheck/test script in their package manifests. Run `npx tsc --noEmit` from each app directory and perform Android/web builds before release.
- Do not treat these changes as a production release or merge them into `main` until those checks pass.
- The Android APK workflow was updated to include this fix branch in its push trigger. GitHub currently reports zero workflow runs for the latest branch commit, so no APK/AAB build has actually started or completed. The workflow requires the configured Android signing secrets.

## Remaining review items (not changed here)

- Recheck push-token registration after login/session restoration; startup registration may run before authentication is ready.
- Review receipt/certificate upload transport and server-side content validation. The body-size mismatch was addressed, but base64-in-JSON remains less efficient than multipart/object storage.
- Review checkout pricing so the server remains the sole source of truth for plan price and duration.
- Review remaining placeholder UI actions, chat presence semantics, secure token storage, realtime subscription cleanup, and other previously identified navigation/UI items.
