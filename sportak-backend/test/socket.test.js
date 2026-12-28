'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { io: ioClient } = require('socket.io-client');
const { start, stop, api, baseUrl, demoPassword } = require('./bootstrap');

let captainToken;
let traineeToken;
let captainId;
let traineeId;
let conversationId;

test.before(async () => {
  await start();

  const captain = await api('/api/auth/login', {
    method: 'POST',
    body: { identifier: '01000000001', password: demoPassword },
  });
  captainToken = captain.body.tokens.accessToken;
  captainId = captain.body.user.id;

  const trainee = await api('/api/auth/login', {
    method: 'POST',
    body: { identifier: '01000000002', password: demoPassword },
  });
  traineeToken = trainee.body.tokens.accessToken;
  traineeId = trainee.body.user.id;

  const convo = await api('/api/conversations', {
    method: 'POST',
    token: traineeToken,
    body: { userId: captainId },
  });
  conversationId = convo.body.conversationId;
});

test.after(async () => {
  await stop();
});

function connect(token) {
  return ioClient(baseUrl, { auth: { token }, transports: ['websocket'], forceNew: true });
}

test('a socket without a token is refused', async () => {
  const socket = ioClient(baseUrl, { transports: ['websocket'], forceNew: true });
  const error = await new Promise((resolve) => socket.on('connect_error', resolve));
  assert.ok(error, 'the connection must be refused without a token');
  socket.close();
});

test('a realtime message reaches the other side and is persisted', async () => {
  const captainSocket = connect(captainToken);
  const traineeSocket = connect(traineeToken);

  await Promise.all([
    new Promise((r) => captainSocket.on('connect', r)),
    new Promise((r) => traineeSocket.on('connect', r)),
  ]);

  const joined = await new Promise((resolve) => captainSocket.emit('conversation:join', { conversationId }, resolve));
  assert.equal(joined.ok, true);

  const incoming = new Promise((resolve) => captainSocket.once('message:new', resolve));
  const ack = await new Promise((resolve) => traineeSocket.emit('message:send', { conversationId, text: 'رسالة من السوكيت' }, resolve));
  assert.equal(ack.ok, true, JSON.stringify(ack));

  const received = await incoming;
  assert.equal(received.text, 'رسالة من السوكيت');
  assert.equal(received.senderId, traineeId);

  const history = await api(`/api/conversations/${conversationId}/messages`, { token: captainToken });
  assert.ok(history.body.messages.some((m) => m.id === received.id));

  captainSocket.close();
  traineeSocket.close();
});

test('a socket cannot join a conversation it is not part of', async () => {
  const outsider = await api('/api/auth/register', {
    method: 'POST',
    body: { role: 'trainee', name: 'غريب', phone: `0118${Date.now().toString().slice(-7)}`, password: 'Password123' },
  });
  const socket = connect(outsider.body.tokens.accessToken);
  await new Promise((r) => socket.on('connect', r));

  const result = await new Promise((resolve) => socket.emit('conversation:join', { conversationId }, resolve));
  assert.equal(result.ok, false);

  socket.close();
});
