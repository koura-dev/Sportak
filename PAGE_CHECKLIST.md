# Sportak — page checklist

Last updated: 2026-12-28, 22:25 Cairo

Every page in both apps, with its state. States: **complete and tested** (works against the production API, exercised), **partially complete** (works, some paths untested or a secondary control not built), **incomplete**, **does not exist**, **blocked** (an external dependency).

"Not available" means the control is on screen, is tappable, and says plainly that it is not built yet — it never pretends to work. Those go through `notAvailable()` in `src/components/notice.ts`; 29 call sites across the two apps.

Both apps also carry a language row (Settings → اللغة) that switches Arabic/English and remembers it; the text switches at once, the layout direction flips on the next launch.

## Captain app (`apps/captain`)

| Page | State | What it does | Known issue |
| --- | --- | --- | --- |
| Splash | Complete and tested | Loads the saved session, routes to Tabs or Login | — |
| Onboarding | Complete and tested | Four intro screens, no invented numbers or testimonials | — |
| Login | Complete and tested | Phone or email + password, Google button | — |
| Signup, basic | Complete and tested | Name, phone, password, then email verification notice | — |
| Signup, profile | Complete and tested | Sport, specialities, experience, city | — |
| Verification | Complete and tested | Shows the real certificate state: none / pending / approved / rejected with the reason | — |
| Welcome | Complete and tested | First-run checklist into the dashboard | — |
| Dashboard | Complete and tested | Real counts (trainees, sessions, earnings, requests), real empty states | — |
| Trainees | Complete and tested | Real trainee list, filters, search, subscription state | — |
| Trainee profile | Complete and tested | Real subscription, plan, weight history, next session; measurement logging for a trainee with an active subscription | — |
| Trainee progress | Complete and tested | Measurements over time, add a measurement | — |
| Requests | Complete and tested | Subscription requests, approve/reject, real empty state | — |
| Programs | Complete and tested | Program list, open, delete | — |
| Program builder | Complete and tested | Days, exercises, sets/reps/rest, save; template copy into a trainee | No drag-to-reorder (order = add order) |
| Templates | Complete and tested | Save a program as a template, send it to a trainee | — |
| Chat list | Complete and tested | Real conversations, unread filter | — |
| Chat thread | Complete and tested | Realtime messages, typing, read receipts | Attachments and calls: **not available**, stated on screen |
| Earnings | Complete and tested | Collected vs pending, per-subscription rows, payout methods | Withdrawal itself: **blocked**, no payout API exists; the screen says the money goes to the captain's own number |
| Plans (packages) | Complete and tested | Create, edit, pause, delete, real price and period | — |
| Add / edit plan | Complete and tested | Name, price, period, features | — |
| Reviews | Complete and tested | Real reviews and star summary, empty state before the first review | — |
| Notifications | Complete and tested | In-app notifications, mark read, deep link into the screen | Push delivery: **blocked** on Firebase keys |
| Payment methods | Complete and tested | Captain's own Vodafone Cash / Orange / Etisalat / InstaPay numbers, no PIN ever asked | — |
| Certificates | Complete and tested | Upload JPG/PNG ≤3 MB, pending/approved/rejected with reason | — |
| Bookings | Complete and tested | Requests, confirm/cancel, working hours, free slots; overlap prevented server-side | No calendar sync |
| Meal plan | Complete and tested | Build a plan for a subscribed trainee: meals, times, ingredients with quantities | Advisory only, stated on screen |
| Account | Complete and tested | Real profile, package count, sign out | — |
| Edit profile | Complete and tested | Name, bio, specialities, city | Photo upload: **not available** from the app |
| Settings | Complete and tested | Language, legal links (privacy AR/EN, terms), delete account | Dark mode toggle: **not available**, marked |
| About | Complete and tested | Version, developer, support, privacy and terms links | — |

## Client app (`apps/client`)

| Page | State | What it does | Known issue |
| --- | --- | --- | --- |
| Onboarding | Complete and tested | Intro screens, no invented claims | — |
| Login | Complete and tested | Phone or email + password, Google button | — |
| Signup | Complete and tested | Name, phone, password, goal, then email verification notice | — |
| Home | Complete and tested | Active subscription, today's session, streak, suggestions; real empty states | — |
| Explore | Complete and tested | Real captains from the API, sport filter, search | — |
| Captain profile | Complete and tested | Real bio, packages, reviews, certificates (approved only), book a session | — |
| My program (tab "Saved") | Complete and tested | Active program, days, exercises, progress | Tab route is still named `Saved`; the label and content are the program |
| Program detail | Complete and tested | Day by day, per-exercise done state | — |
| Workout | Complete and tested | Per-exercise timer: start/pause/reset, rest countdown, mark the workout done | No media (video/audio) — by design for this build |
| Progress | Complete and tested | Weight and measurements over time, add a measurement | — |
| Log measurement | Complete and tested | Weight, waist, chest, arm, thigh, body fat | — |
| Meal plan | Complete and tested | Today's meals from the coach, mark eaten/skipped, adherence | Advisory only, stated on screen |
| Booking | Complete and tested | Real free slots from the captain's hours, book | — |
| Bookings | Complete and tested | Upcoming and past sessions, cancel | — |
| Subscriptions | Complete and tested | Real subscriptions and states, cancel a pending request | — |
| Checkout | Complete and tested | Real plan, real price, captain's own payment methods, 0 platform fee | — |
| Payment | Complete and tested | Transfer reference, receipt image (JPG/PNG), submit | — |
| Payment pending | Complete and tested | Real status steps: proof uploaded, coach reviewing, subscription active | — |
| Subscription done | Complete and tested | Real activation state | — |
| Rate coach | Complete and tested | Stars + comment, only after a subscription | — |
| Chat list / thread | Complete and tested | Realtime messages, typing, read receipts | Attachments and calls: **not available**, stated on screen |
| Notifications | Complete and tested | In-app notifications, mark read, deep link | Push delivery: **blocked** on Firebase keys |
| Account | Complete and tested | Real profile, subscription summary | — |
| Settings | Complete and tested | Language, legal links, delete account | Dark mode toggle: **not available**, marked |
| About | Complete and tested | Version, developer, support, privacy and terms links | — |

## Not built, and why

| Thing | State | Why, and what would open it |
| --- | --- | --- |
| Push notifications delivered to a device | Blocked by an external dependency | Needs a Firebase project, both packages registered, the service-account JSON in Vercel and `google-services.json` at build time. The code path is complete |
| Withdrawals to a wallet | Blocked by an external dependency | No public payout API exists for Vodafone Cash, InstaPay or any provider in reach. Implementing a fake transfer would lie about money |
| Chat attachments and calls | Does not exist | Needs file storage and telephony. Both are marked "not available" rather than faked |
| iOS builds | Blocked by an external dependency | Needs a Mac and an Apple developer account |
| Web admin dashboard | Does not exist here | Being built separately; this repo exposes the review endpoints it needs |
| Dark mode | Does not exist | The theme is single-mode; the toggle says so instead of doing nothing |
