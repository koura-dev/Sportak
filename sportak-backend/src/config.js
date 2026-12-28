'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: required('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/sportak'),
  databaseSsl: String(process.env.DATABASE_SSL || 'false').toLowerCase() === 'true',
  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET', 'dev-access-secret-change-me'),
    refreshSecret: required('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me'),
    accessTtl: Number(process.env.ACCESS_TOKEN_TTL || 900),
    refreshTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30),
  },
  // No default: the seed refuses to run without SEED_PASSWORD (see src/db/seed.js).
  seedPassword: process.env.SEED_PASSWORD || '',
  google: {
    // Web client id from Google Cloud Console — the audience of the ID token.
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    // Android client ids are also accepted as audiences: Google issues the ID
    // token to the Android client, and the backend is the one verifying it.
    androidClientIds: (process.env.GOOGLE_ANDROID_CLIENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
};

config.admin = {
  // A staff session is deliberately separate from a user session: its own
  // audience, its own secret (falls back to the access secret) and a short life.
  jwtSecret: process.env.ADMIN_JWT_SECRET || config.jwt.accessSecret,
  ttl: process.env.ADMIN_TOKEN_TTL || '12h',
};

config.isProd = config.env === 'production';

/**
 * Production refuses to start on a weak or shared secret. A 32-character floor
 * keeps a guessable secret out of production, and the two secrets must differ so
 * a leaked access secret cannot mint refresh tokens.
 */
if (config.isProd) {
  const weak = (secret) =>
    secret.length < 32 ||
    secret.startsWith('dev-') ||
    /change[-_]?me|secret|password|example|test/i.test(secret) ||
    new Set(secret).size < 10;

  if (weak(config.jwt.accessSecret)) {
    throw new Error('Refusing to start in production: JWT_ACCESS_SECRET is missing, short or guessable (needs 32+ random characters)');
  }
  if (weak(config.jwt.refreshSecret)) {
    throw new Error('Refusing to start in production: JWT_REFRESH_SECRET is missing, short or guessable (needs 32+ random characters)');
  }
  if (config.jwt.accessSecret === config.jwt.refreshSecret) {
    throw new Error('Refusing to start in production: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
  if (config.admin.jwtSecret === config.jwt.accessSecret && !process.env.ADMIN_JWT_SECRET) {
    console.warn('[config] ADMIN_JWT_SECRET is not set; staff sessions share the access secret. Set it.');
  }
}

module.exports = config;
