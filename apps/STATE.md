# Sportak split — build state (agent notes)

Goal: two separate Android apps (captain, client), each with its own design, plus APKs on GitHub releases.

## Done
- `apps/captain/` — standalone Expo app (slug sportak-captain, package com.sportak.captain).
  - `src/theme/tokens.ts`: dark "cockpit" system, accent #F97316 from the user's logo, navy-tinted graphite surfaces.
  - `src/components/ui.tsx`: Screen, Card, StatTile, Ring, Bars, Progress, Pill, Btn, Field, Chip, Toggle, Avatar.
  - `src/navigation/`: custom dark TabBar + RootNavigator (Splash, Onboarding, Login, Otp, SignupBasic, SignupProfile, Verification, Welcome, Tabs[Dashboard/Trainees/Programs/Chat/Account], TraineeProfile, TraineeProgress, Requests, ProgramBuilder, Templates, AddExercise, ChatThread, Earnings, Plans, AddPlan, Reviews, Notifications, Settings, EditProfile, Certificates, MealPlan).
  - `src/data/mock.ts`: realistic Egyptian demo data.
  - `assets/`: user's new logo (icon.png, adaptive-icon.png, splash.png composed from it).
  - Shot mode: web build reads `?shot=<RouteName>` to open any screen directly (used for screenshots).
- `apps/client/` — folder + package.json only, not built yet.

## Blocker
- `npm install` / `pnpm install` in `apps/captain` gets SIGKILLed (~90-100s, 2 GB box, 1 CPU).
  pnpm store is now persistent at `/workspace/.pnpm-store` (205 MB) so each retry makes progress.
  Next: keep re-running `pnpm install --prefer-offline --ignore-scripts` until node_modules is complete,
  then `npx expo export --platform web`, serve `dist/`, and screenshot with google-chrome headless.

## Next
1. Finish install, export web, screenshot captain key screens, send to main.
2. Build apps/client with a contrasting light identity (indigo/mint).
3. EAS build both (Expo credential in vault "Expo (qoura.x)"), publish APKs on GitHub releases (needs a GitHub token: vault has "GitHub token - koura.top site deploy" but it is not readable as a value).

## Install tactics that actually work (2026-12-28 14:43)
- Store is warm (506 packages cached in /workspace/.pnpm-store). Linking 506 packages takes ~150s on this 1-CPU box,
  but a bash call is capped at ~115s, so a single full `pnpm install` never finishes.
- Do it in two stages:
  1. Copy package.json to package.full.json, then strip package.json down to expo + react + react-native + expo-status-bar
     (plus expo-font if needed), run `pnpm install --offline --ignore-scripts --child-concurrency=4` (finishes in time).
  2. Restore package.full.json over package.json and run the same command again: it only links the newly added packages.
- Do NOT try nohup/setsid: detached processes are killed when the bash call returns.
- /tmp in the workspace box is per-call scratch; write logs under /workspace/.

## Client app progress (2026-12-28 14:53)
- `apps/client/`: light indigo/mint identity. Tokens, ui kit (Screen, Card, Btn, Pill, Avatar, Stars, Progress, Chip, Field), floating pill TabBar.
- Screens done: home (discovery + weekly streak hero), explore (coach list + filters), captain_profile (CV, plans, reviews, sticky CTA).
- Screenshots: apps/client/shots/{Home,Explore,CaptainProfile}.png — verified visually.
- Build recipe that works (fast, local disk): copy source to ~/build/<app> (tar, exclude node_modules), `pnpm install --store-dir /home/sandbox/.pnpm-store --ignore-scripts`,
  `npx expo export --platform web`, then serve dist/ and shoot with google-chrome headless `--window-size=390,844 --force-device-scale-factor=2 "?shot=<Route>"`.
  /workspace is an rclone/S3 mount: never install node_modules there, always in ~/build.
- Shot mode: `?shot=<StackRoute>`; tab routes (Home/Subscriptions/Chat/Saved/Profile) are handled by the TABS list in App.tsx + setShotTab.
- Still to build for client: onboarding, login, otp, signup, welcome, checkout, payment, payment pending, subscription done, program, workout, exercise details, meal plan, progress, log measurement, chat list, chat thread, subscriptions, rate coach, account, notifications, settings. Tab placeholders currently point at HomeScreen for Chat/Saved/Profile — must be replaced.

## Client app: fixed defects from main (2026-12-28 14:55)
- Bottom padding raised to 150 on every client screen so the floating tab bar never covers the last section.
- Currency is now "ج.م" everywhere (captain profile plan prices were bare numbers).
- Onboarding was shifted off-screen by a negative-offset glow gradient: root now has overflow hidden and the glow is inset 0.
- Btn base style got borderRadius so non-primary buttons are rounded like the rest.
- Client screens added since: onboarding, login, otp, signup (routes registered).
- KNOWN ISSUE to verify next: signup title "بياناتك وهدفك" looked flush against the right edge / possibly 20px overflow. Check at 360 and 390 and fix.
- Demo data check: no real phone/email of the user in either app's mock data (captain mock uses fictional 010 2345 6789 / ahmed.samy@sportak.app).
