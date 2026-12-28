'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, api, demoPassword } = require('./bootstrap');

const DEMO = { captainPhone: '01000000001', traineePhone: '01000000002', password: demoPassword };

let captainToken;
let traineeToken;
let freshTrainee;      // a trainee created by this run, used for the write flows
let freshTraineeToken;
let planId;

test.before(async () => {
  await start();

  const captain = await api('/api/auth/login', {
    method: 'POST',
    body: { identifier: DEMO.captainPhone, password: DEMO.password },
  });
  assert.equal(captain.status, 200, JSON.stringify(captain.body));
  captainToken = captain.body.tokens.accessToken;

  const trainee = await api('/api/auth/login', {
    method: 'POST',
    body: { identifier: DEMO.traineePhone, password: DEMO.password },
  });
  assert.equal(trainee.status, 200, JSON.stringify(trainee.body));
  traineeToken = trainee.body.tokens.accessToken;
});

test.after(async () => {
  await stop();
});

test('health check answers', async () => {
  const res = await api('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('register with a phone number, then log in with it and with the email', async () => {
  const phone = `0109${Date.now().toString().slice(-7)}`;
  const email = `new${Date.now()}@sportak.app`;

  const created = await api('/api/auth/register', {
    method: 'POST',
    body: { role: 'trainee', name: 'متدرب تجريبي', phone, email, password: 'Password123', goal: 'تخسيس' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.ok(created.body.tokens.accessToken);
  assert.equal(created.body.user.phone, phone);

  freshTrainee = created.body.user;
  freshTraineeToken = created.body.tokens.accessToken;

  const byPhone = await api('/api/auth/login', { method: 'POST', body: { identifier: phone, password: 'Password123' } });
  assert.equal(byPhone.status, 200);

  const byEmail = await api('/api/auth/login', { method: 'POST', body: { identifier: email, password: 'Password123' } });
  assert.equal(byEmail.status, 200);

  const wrong = await api('/api/auth/login', { method: 'POST', body: { identifier: phone, password: 'nope' } });
  assert.equal(wrong.status, 401);
});

test('registering the same phone twice is rejected', async () => {
  const phone = freshTrainee.phone;
  const again = await api('/api/auth/register', {
    method: 'POST',
    body: { role: 'trainee', name: 'مكرر', phone, password: 'Password123' },
  });
  assert.equal(again.status, 409);
});

test('refresh rotates the token pair and the old refresh token stops working', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { identifier: DEMO.traineePhone, password: DEMO.password },
  });
  const { refreshToken } = login.body.tokens;

  const refreshed = await api('/api/auth/refresh', { method: 'POST', body: { refreshToken } });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.body.tokens.accessToken);
  assert.notEqual(refreshed.body.tokens.refreshToken, refreshToken);

  const reuse = await api('/api/auth/refresh', { method: 'POST', body: { refreshToken } });
  assert.equal(reuse.status, 401);
});

test('GET /api/me returns the signed-in user and a captain profile for captains', async () => {
  const trainee = await api('/api/me', { token: traineeToken });
  assert.equal(trainee.status, 200);
  assert.equal(trainee.body.user.role, 'trainee');

  const captain = await api('/api/me', { token: captainToken });
  assert.equal(captain.status, 200);
  assert.equal(captain.body.captain.title, 'مدرب كمال أجسام وتغذية');
  assert.ok(captain.body.captain.rating >= 4);

  const anonymous = await api('/api/me');
  assert.equal(anonymous.status, 401);
});

test('discovery lists seeded captains, filters and search work', async () => {
  const all = await api('/api/captains');
  assert.equal(all.status, 200);
  assert.ok(all.body.total >= 4);
  assert.ok(all.body.captains[0].priceFrom > 0);

  const search = await api('/api/captains?q=سارة');
  assert.equal(search.status, 200);
  assert.equal(search.body.captains.length, 1);
  assert.equal(search.body.captains[0].name, 'سارة منصور');

  const verified = await api('/api/captains?verified=true');
  assert.ok(verified.body.captains.every((c) => c.verified === true));

  const cheap = await api('/api/captains?maxPrice=600');
  assert.ok(cheap.body.captains.every((c) => c.priceFrom <= 600));

  const profile = await api(`/api/captains/${all.body.captains.find((c) => c.name === 'أحمد سامي').id}`);
  assert.equal(profile.status, 200);
  assert.ok(profile.body.plans.length >= 3);
  assert.ok(profile.body.reviews.length >= 3);
});

test('a trainee subscribes, the captain approves, and the subscription goes active', async () => {
  const captains = await api('/api/captains?q=أحمد');
  const captainId = captains.body.captains[0].id;
  const profile = await api(`/api/captains/${captainId}`);
  planId = profile.body.plans.find((p) => p.name === 'باقة التنشيف').id;

  const created = await api('/api/subscriptions', {
    method: 'POST',
    token: freshTraineeToken,
    body: { planId, paymentMethod: 'instapay', note: 'حولت على إنستاباي' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.subscription.status, 'pending');
  const subscriptionId = created.body.subscription.id;

  const duplicate = await api('/api/subscriptions', {
    method: 'POST',
    token: freshTraineeToken,
    body: { planId },
  });
  assert.equal(duplicate.status, 409);

  const captainSees = await api('/api/subscriptions?status=pending', { token: captainToken });
  assert.ok(captainSees.body.subscriptions.some((s) => s.id === subscriptionId));

  const forbidden = await api(`/api/subscriptions/${subscriptionId}/approve`, { method: 'POST', token: freshTraineeToken });
  assert.equal(forbidden.status, 403);

  const approved = await api(`/api/subscriptions/${subscriptionId}/approve`, { method: 'POST', token: captainToken });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));
  assert.equal(approved.body.subscription.status, 'active');
  assert.ok(approved.body.subscription.endDate);

  const trainees = await api('/api/captains/me/trainees', { token: captainToken });
  assert.ok(trainees.body.trainees.some((t) => t.id === freshTrainee.id));
});

test('a trainee reviews the captain and the captain rating is recalculated', async () => {
  const before = await api('/api/me', { token: captainToken });
  const reviewsBefore = before.body.captain.reviewsCount;

  const created = await api('/api/reviews', {
    method: 'POST',
    token: freshTraineeToken,
    body: { captainId: before.body.captain.id, rating: 5, comment: 'متابعة ممتازة' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));

  const after = await api('/api/me', { token: captainToken });
  assert.equal(after.body.captain.reviewsCount, reviewsBefore + 1);

  const duplicate = await api('/api/reviews', {
    method: 'POST',
    token: freshTraineeToken,
    body: { captainId: before.body.captain.id, rating: 4 },
  });
  assert.equal(duplicate.status, 409);

  const notSubscribed = await api('/api/reviews', {
    method: 'POST',
    token: freshTraineeToken,
    body: { captainId: (await api('/api/captains?q=يوسف')).body.captains[0].id, rating: 1 },
  });
  assert.equal(notSubscribed.status, 403);
});

test('captain builds a program and the trainee can read and tick it', async () => {
  const created = await api('/api/programs', {
    method: 'POST',
    token: captainToken,
    body: {
      name: 'برنامج تجريبي',
      traineeId: freshTrainee.id,
      days: [
        { dayKey: 'sat', name: 'السبت', workoutTitle: 'صدر' },
        { dayKey: 'mon', name: 'الاتنين', workoutTitle: 'ظهر' },
      ],
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const program = created.body.program;
  assert.equal(program.days.length, 2);

  const added = await api(`/api/workout-days/${program.days[0].id}/exercises`, {
    method: 'POST',
    token: captainToken,
    body: { name: 'بنش برس تجريبي', muscleGroup: 'صدر', sets: '4', reps: 10 },
  });
  assert.equal(added.status, 201, JSON.stringify(added.body));

  const traineeView = await api('/api/programs', { token: freshTraineeToken });
  assert.equal(traineeView.status, 200);
  const mine = traineeView.body.programs.find((p) => p.id === program.id);
  assert.ok(mine, 'trainee sees the program assigned to them');
  assert.equal(mine.days[0].exercises.length, 1);

  const ticked = await api(`/api/program-exercises/${added.body.exercise.id}`, {
    method: 'PATCH',
    token: freshTraineeToken,
    body: { completed: true },
  });
  assert.equal(ticked.status, 200);
  assert.equal(ticked.body.exercise.completed, true);

  const outsider = await api(`/api/programs/${program.id}`, { token: traineeToken });
  assert.equal(outsider.status, 403);
});

test('progress entries: trainee logs, their captain reads, strangers do not', async () => {
  const logged = await api('/api/progress', {
    method: 'POST',
    token: freshTraineeToken,
    body: { weight: 82.5, bodyFat: 19.4, waist: 88 },
  });
  assert.equal(logged.status, 201, JSON.stringify(logged.body));

  const mine = await api('/api/progress', { token: freshTraineeToken });
  assert.equal(mine.body.measurements.length, 1);

  const captainRead = await api(`/api/progress?traineeId=${freshTrainee.id}`, { token: captainToken });
  assert.equal(captainRead.status, 200);
  assert.equal(captainRead.body.measurements.length, 1);

  const stranger = await api(`/api/progress?traineeId=${freshTrainee.id}`, { token: traineeToken });
  assert.equal(stranger.status, 403);
});

test('sessions can be booked by the captain and read by the trainee', async () => {
  const booked = await api('/api/sessions', {
    method: 'POST',
    token: captainToken,
    body: { traineeId: freshTrainee.id, scheduledAt: new Date(Date.now() + 86_400_000).toISOString(), title: 'جلسة تجريبية' },
  });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));

  const traineeList = await api('/api/sessions', { token: freshTraineeToken });
  assert.ok(traineeList.body.sessions.some((s) => s.id === booked.body.session.id));

  const strangerBooking = await api('/api/sessions', {
    method: 'POST',
    token: captainToken,
    body: { traineeId: '00000000-0000-0000-0000-000000000000', scheduledAt: new Date().toISOString() },
  });
  assert.equal(strangerBooking.status, 403);
});

test('chat: conversation, messages, read receipts and access control', async () => {
  const captainMe = await api('/api/me', { token: captainToken });

  const convo = await api('/api/conversations', {
    method: 'POST',
    token: freshTraineeToken,
    body: { userId: captainMe.body.user.id },
  });
  assert.equal(convo.status, 201, JSON.stringify(convo.body));
  const conversationId = convo.body.conversationId;

  const sent = await api(`/api/conversations/${conversationId}/messages`, {
    method: 'POST',
    token: freshTraineeToken,
    body: { text: 'مساء الخير يا كابتن' },
  });
  assert.equal(sent.status, 201);

  const captainList = await api('/api/conversations', { token: captainToken });
  const row = captainList.body.conversations.find((c) => c.id === conversationId);
  assert.ok(row);
  assert.equal(row.unreadCount, 1);
  assert.equal(row.peer.id, freshTrainee.id);

  const read = await api(`/api/conversations/${conversationId}/read`, { method: 'POST', token: captainToken });
  assert.equal(read.status, 200);

  const afterRead = await api('/api/conversations', { token: captainToken });
  assert.equal(afterRead.body.conversations.find((c) => c.id === conversationId).unreadCount, 0);

  const intruder = await api(`/api/conversations/${conversationId}/messages`, { token: traineeToken });
  assert.equal(intruder.status, 404);
});

test('notifications are created for the receiving side', async () => {
  const list = await api('/api/notifications', { token: captainToken });
  assert.equal(list.status, 200);
  assert.ok(list.body.notifications.length >= 1);

  const first = list.body.notifications[0];
  const read = await api(`/api/notifications/${first.id}/read`, { method: 'POST', token: captainToken });
  assert.equal(read.status, 200);
});

test('captain dashboard returns counts, earnings and the week series', async () => {
  const dash = await api('/api/captains/me/dashboard', { token: captainToken });
  assert.equal(dash.status, 200, JSON.stringify(dash.body));
  assert.ok(dash.body.counts.activeSubscriptions >= 3);
  assert.equal(dash.body.week.length, 7);
  assert.ok(typeof dash.body.earnings.thisMonth === 'number');
});

test('google sign-in rejects a token it cannot verify', async () => {
  const res = await api('/api/auth/google', {
    method: 'POST',
    body: { idToken: 'not-a-real-google-token', role: 'trainee' },
  });
  // Either the server has no Google client configured (400) or it refuses the
  // token (401). It must never accept it and never fall over with a 500.
  assert.ok([400, 401].includes(res.status), JSON.stringify(res.body));
  assert.notEqual(res.status, 500);
});

test('login is throttled after repeated failures for the same identifier', async () => {
  const identifier = '01099999999';
  let limited = null;
  for (let i = 0; i < 8; i += 1) {
    const res = await api('/api/auth/login', { method: 'POST', body: { identifier, password: 'wrong-password' } });
    if (res.status === 429) {
      limited = res;
      break;
    }
  }
  assert.ok(limited, 'the 6th+ attempt must be rate limited');
  assert.equal(limited.body.error.code, 'rate_limited');
});

test('security headers are set on API responses', async () => {
  const res = await fetch(`${require('./bootstrap').baseUrl}/health`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(res.headers.get('x-frame-options'));
  assert.equal(res.headers.get('x-powered-by'), null);
});
