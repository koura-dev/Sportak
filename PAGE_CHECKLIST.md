# Sportak — page checklist

Every screen in both apps, what it does, and how it was checked. "Checked" means the screen was read in the built bundle and the API calls behind it were exercised against the live server. There is no UI automation in this environment, so a device-level tap test is listed as **manual** where it still needs one.

## Captain app

| Screen | State | Data source | Checked |
| --- | --- | --- | --- |
| splash | static | — | built |
| onboarding | static copy | — | copy reviewed, no invented claims |
| welcome | live | `GET /api/me` | API verified |
| login | live | `POST /api/auth/login` | API verified, manual tap test pending |
| signup (basic) | live | `POST /api/auth/register` | API verified |
| signup profile | live | `PATCH /api/me`, `PATCH /api/captains/me` | API verified |
| verification | live | `GET /api/me` | API verified |
| dashboard | live | `/api/captains/me/dashboard`, `/api/sessions`, `/api/subscriptions` | API verified |
| trainees | live | `/api/captains/me/trainees` | API verified |
| trainee profile | live | trainees + `/api/progress?traineeId` | API verified |
| trainee progress | live | `GET/POST /api/progress` | API verified (captain logging works, stranger gets 403) |
| programs | live | `/api/programs` | API verified |
| program builder | live | `POST /api/programs`, days, exercises | API verified |
| templates | live | `/api/programs?templates=true`, copy into trainee | API verified |
| plans | live | `/api/plans?mine=true` | API verified |
| add / edit plan | live | `POST/PATCH/DELETE /api/plans` | API verified |
| requests | live | `/api/subscriptions?status=`, approve/reject | API verified |
| earnings | live | `/api/subscriptions` | API verified; withdrawal marked unavailable |
| reviews | live | `/api/reviews?captainId` | API verified |
| certificates | partial | `/api/certificates/mine` (upload endpoint exists) | API verified server-side; **app upload not wired yet** |
| notifications | live | `/api/notifications` | API verified |
| payment methods | live | `/api/captains/me/payment-methods` | API verified |
| chat list | live | `/api/conversations` | API verified |
| chat thread | live | messages + Ably | verified between two API clients; attachments and calls marked unavailable |
| account | live | `GET /api/me`, dashboard | API verified |
| edit profile | live | `PATCH /api/me`, `PATCH /api/captains/me` | API verified |
| settings | live | legal pages, `DELETE /api/me` | links verified; delete is manual-test only |
| meal plan | marked unavailable | — | no backend yet |
| about | static | real links | built |

## Client app

| Screen | State | Data source | Checked |
| --- | --- | --- | --- |
| splash / onboarding | static copy | — | copy reviewed, no invented claims |
| login | live | `POST /api/auth/login` | API verified |
| signup | live | `POST /api/auth/register` | API verified |
| home | live | `/api/me`, active subscription, program, `/api/captains` | API verified |
| explore | live | `/api/captains` | API verified |
| captain profile | live | `/api/captains/:id`, favourites, open chat | API verified |
| checkout | live | `/api/captains/:id` plans, `POST /api/subscriptions` | API verified |
| payment | live | captain payment methods, submit proof | API verified |
| payment pending | live | `/api/subscriptions` | API verified |
| subscription done | live | `/api/subscriptions` | API verified |
| subscriptions | live | list + cancel | API verified |
| program | live | `/api/programs` | API verified |
| workout | live | program day + `PATCH /api/program-exercises/:id` | API verified; timer is client-side state |
| progress | live | `/api/progress` | API verified |
| log measurement | live | `POST /api/progress` | API verified; photo attach marked unavailable |
| rate coach | live | `POST /api/reviews` | API verified |
| notifications | live | `/api/notifications` | API verified |
| account | live | `/api/me`, subscriptions | API verified |
| settings | live | legal pages, `DELETE /api/me` | links verified; delete is manual-test only |
| chat list / thread | live | conversations + Ably | verified between two API clients |
| meal plan | marked unavailable | — | no backend yet |
| about | static | real links | built |

## Still to build (tracked in PROJECT_STATUS.md)

- Captain certificate upload in the app, and the admin review screen in the dashboard (separate).
- Bookings and availability, end to end.
- Meal plans, end to end.
- Push notifications, full code path.
- English strings and a language switch.
- Integration tests for the full trainee → captain journey.
