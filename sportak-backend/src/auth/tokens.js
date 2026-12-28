'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db/pool');

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessTtl,
  });
}

/**
 * Issues a refresh token and records its hash. The raw token only ever exists
 * in the response, so a leaked database cannot be used to mint new sessions.
 */
async function issueRefreshToken(userId, userAgent) {
  const expiresAt = new Date(Date.now() + config.jwt.refreshTtlDays * 86_400_000);
  const token = jwt.sign(
    { sub: userId, jti: crypto.randomUUID() },
    config.jwt.refreshSecret,
    { expiresIn: `${config.jwt.refreshTtlDays}d` }
  );
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent)
     VALUES ($1, $2, $3, $4)`,
    [userId, sha256(token), expiresAt, userAgent || null]
  );
  return { token, expiresAt };
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, config.jwt.refreshSecret);
  } catch (_) {
    return null;
  }
}

/** Returns the stored row for a refresh token, or null when unknown/expired/revoked. */
async function findRefreshToken(token) {
  const { rows } = await query(
    `SELECT id, user_id, expires_at, revoked_at
       FROM refresh_tokens
      WHERE token_hash = $1`,
    [sha256(token)]
  );
  const row = rows[0];
  if (!row) return null;
  if (row.revoked_at) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) return null;
  return row;
}

async function revokeRefreshToken(token) {
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [
    sha256(token),
  ]);
}

async function revokeAllForUser(userId) {
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
}

async function buildTokenPair(user, userAgent) {
  const accessToken = signAccessToken(user);
  const refresh = await issueRefreshToken(user.id, userAgent);
  return {
    accessToken,
    refreshToken: refresh.token,
    accessTokenExpiresIn: config.jwt.accessTtl,
    refreshTokenExpiresAt: refresh.expiresAt,
  };
}

module.exports = {
  signAccessToken,
  verifyRefreshToken,
  issueRefreshToken,
  findRefreshToken,
  revokeRefreshToken,
  revokeAllForUser,
  buildTokenPair,
};
