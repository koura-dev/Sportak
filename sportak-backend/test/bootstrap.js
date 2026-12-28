'use strict';

/**
 * Test bootstrap: migrates and seeds a throwaway database, then starts the API
 * (HTTP + Socket.IO) on a random port.
 * Point DATABASE_URL at an empty Postgres database.
 */

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';
process.env.RATE_LIMIT_AUTH_MAX = process.env.RATE_LIMIT_AUTH_MAX || '5';
// The seed refuses to run without this; tests use their own throwaway value.
process.env.SEED_PASSWORD = process.env.SEED_PASSWORD || 'test-seed-password-not-for-production';

const http = require('http');
const { Server } = require('socket.io');
const { createApp } = require('../src/app');
const { attachRealtime } = require('../src/realtime/chat');
const { migrate } = require('../src/db/migrate');
const { seed } = require('../src/db/seed');
const { pool } = require('../src/db/pool');

let server;
let io;
let baseUrl;

async function start() {
  await migrate({ silent: true });
  await seed();

  const app = createApp();
  server = http.createServer(app);
  io = new Server(server);
  attachRealtime(io);
  app.set('io', io);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  return baseUrl;
}

async function stop() {
  if (io) await new Promise((resolve) => io.close(resolve));
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
}

/** Small fetch helper that returns { status, body }. */
async function api(path, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch (_) {
    parsed = text;
  }
  return { status: res.status, body: parsed };
}

module.exports = { start, stop, api, demoPassword: process.env.SEED_PASSWORD, get baseUrl() { return baseUrl; } };
