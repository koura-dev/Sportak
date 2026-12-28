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
  seedPassword: process.env.SEED_PASSWORD || 'Sportak123!',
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

if (config.isProd && (config.jwt.accessSecret.startsWith('dev-') || config.jwt.refreshSecret.startsWith('dev-'))) {
  throw new Error('Refusing to start in production with the default JWT secrets');
}

module.exports = config;
