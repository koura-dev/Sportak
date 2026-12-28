# Wiring the apps to the backend

The API lives in `../sportak-backend` (Node + Express + PostgreSQL). Both apps talk to it
through one value:

```
EXPO_PUBLIC_API_URL=https://your-api-host
```

Nothing else about the server ships in the app. There is no database URL and no secret in
the bundle.

When `EXPO_PUBLIC_API_URL` is empty the app runs on the demo data in `src/data/mock.ts`, so
a build without a server still opens and works. Screens read through `useApiResource`,
which returns the live data when the server answers and the demo data otherwise.

## What is already in each app

- `src/data/api.ts` — fetch wrapper, token storage in AsyncStorage, automatic refresh on
  401, `ApiError` with the server's message.
- `src/data/store.ts` — typed calls grouped by domain: `auth`, `captains`, `plans`,
  `subscriptions`, `sessions`, `programs`, `progress`, `chat`, `reviews`, `misc`.
- `src/data/useApi.ts` — `useApiResource(load, fallback, deps)` for reads and
  `useApiAction(fn)` for writes.

## Wiring a read screen

```tsx
import { captains } from '../data/store';
import { useApiResource } from '../data/useApi';
import { coaches } from '../data/mock';

const { data, live } = useApiResource(() => captains.list().then((r) => r.captains), coaches);
```

`data` is a `CaptainCard[]`, which carries the same fields the mock `Coach` objects do
(`name`, `title`, `rating`, `priceFrom`, `verified`, `tags`, `bio`). Map once per screen
where the names differ, and keep the layout untouched — the screens are audited at 360px
for overflow, so a live value must not introduce a longer string than the demo one without
wrapping.

## Wiring a write screen

```tsx
const { run: subscribe, busy, error } = useApiAction(subscriptions.create);
await subscribe({ planId, paymentMethod: 'vodafone_cash' });
```

## Auth

`auth.login(identifier, password)` accepts a phone number or an email and stores the token
pair. `auth.register({ role, name, phone, email, password })` creates the account.
`auth.google(idToken, role)` exchanges a Google ID token for our own session — the token is
verified on the server, so the app never sends a user id.

Call `setUnauthorizedHandler(() => navigation.reset({ routes: [{ name: 'Login' }] }))` once at
app start so an expired session drops the user on the login screen instead of an empty list.

## Realtime chat

```tsx
import { io } from 'socket.io-client';
import { API_BASE_URL, getAccessToken } from '../data/api';

const socket = io(API_BASE_URL, { auth: { token: getAccessToken() } });
socket.emit('conversation:join', { conversationId });
socket.on('message:new', (message) => { /* append */ });
socket.emit('message:send', { conversationId, text });
```

## Screens to wire, in order of value

Client app: `home`, `explore`, `captain_profile`, `checkout`, `subscriptions`, `program`,
`workout`, `progress`, `chat_list`, `chat_thread`, `rate_coach`, `notifications`, `account`.

Captain app: `dashboard`, `trainees`, `trainee_profile`, `trainee_progress`, `requests`,
`program_builder`, `plans`, `add_plan`, `chat_list`, `chat_thread`, `earnings`,
`notifications`, `edit_profile`.

Auth screens (`login`, `otp`, `signup`, `onboarding`) on both sides: replace the fake
transition with `auth.login` / `auth.register`, and add the Google button.
