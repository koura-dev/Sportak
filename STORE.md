# Sportak — store listing material

Everything a store asks for, per app. Links are live on the deployed API.

## Shared

- Developer / publisher: **KOURA** — https://koura.top
- Support email: **mohmedkoura400@gmail.com**
- Privacy policy (captain): https://sportak-api-kappa.vercel.app/privacy/captain
- Privacy policy (client): https://sportak-api-kappa.vercel.app/privacy/client
- Terms (captain): https://sportak-api-kappa.vercel.app/terms/captain
- Terms (client): https://sportak-api-kappa.vercel.app/terms/client
- Package names: `com.sportak.captain`, `com.sportak.client`
- Category: Health & Fitness
- Age rating: 12+ (fitness content, no user-generated public content, no ads)
- Content: no ads, no in-app purchases, no card payments. Money moves directly from a trainee to
  their captain by wallet transfer; Sportak takes no fee at launch.
- Permissions the apps ask for: photo library (to attach a transfer receipt), internet. No location,
  no contacts, no camera.

## سبورتاك كابتن (Sportak Captain)

Short description (80 chars):
> تطبيق الكابتن: باقاتك، متدربينك، برامجهم، ومتابعتهم اليومية في مكان واحد.

Long description:
> سبورتاك كابتن هو تطبيق المدرب الشخصي في سبورتاك. تنشر باقاتك وأسعارك، تستقبل طلبات الاشتراك
> وتأكد الدفع بعد ما تشوف إثبات التحويل، تبني برامج التمرين والتغذية لكل متدرب، تتابع القياسات
> والتقدم، وتتكلم مع متدربينك في شات مباشر. كل متدرب بيشوف برنامجه وقياساته، وإنت بتشوف كل حاجة
> من شاشة واحدة.

## سبورتاك (Sportak)

Short description:
> كابتنك الشخصي: برنامج تمرين وأكل، متابعة قياسات، وشات مباشر.

Long description:
> سبورتاك بيساعدك تلاقي الكابتن المناسب لهدفك، تشترك معاه، وتستلم برنامج تمرين وتغذية مبني عليك.
> تابع وزنك وقياساتك، شوف تقدمك أسبوع بأسبوع، واتكلم مع كابتنك في شات مباشر. الدفع بيتم تحويل
> مباشر للكابتن على رقمه، وترفع رقم العملية أو صورة الإيصال عشان يتأكد اشتراكك.

## Store assets

- App icon: `apps/captain/assets/icon.png`, `apps/client/assets/icon.png` (1024×1024, from the existing
  design assets).
- Adaptive icon: `apps/*/assets/adaptive-icon.png`.
- Phone screenshots: captured from the running apps; the screens to shoot are the dashboard/trainees
  (captain) and home/explore/chat (client). Placeholder files are not shipped.
- Company mark used in the apps: `apps/*/assets/koura-logo.png` (KOURA logo from koura.top).

## Data safety answers (must match the privacy policy)

- Collected: name, phone number, email (optional), Google account identifiers (optional sign-in),
  profile details (sport, city, level, goal, age), body measurements, in-app messages, payment
  method plus transfer reference and receipt image.
- Purpose: app functionality, account management, communication between trainee and captain.
- Shared with third parties: only the processors that run the service — Neon (database), Vercel
  (hosting), Ably (realtime messages), Resend (verification email). No sale of data, no ads.
- Encrypted in transit: yes (HTTPS). Passwords hashed with bcrypt.
- Deletion: request by email to the support address; personal data removed within 30 days.
- No card or wallet credentials are collected.
