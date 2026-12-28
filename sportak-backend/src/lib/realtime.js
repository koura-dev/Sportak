'use strict';

/**
 * Realtime fan-out.
 *
 * Locally the API runs Socket.IO in-process (src/realtime/chat.js). On a
 * serverless host there is no long-lived process, so the same events are
 * published to Ably instead and the apps subscribe there. Both paths write the
 * message through lib/chat.js first, so authorisation is identical either way.
 *
 * ABLY_API_KEY unset  → Ably publishing is a no-op.
 */

const { query } = require('../db/pool');

let rest = null;

function client() {
  const key = process.env.ABLY_API_KEY;
  if (!key) return null;
  if (!rest) {
    // Required lazily so a deployment without Ably never loads it.
    const { createHttpClient } = require('@ably/pubsub-server');
    rest = createHttpClient({ key });
  }
  return rest;
}

const conversationChannel = (conversationId) => `conversation:${conversationId}`;
const userChannel = (userId) => `user:${userId}`;

/** Publish an event; failures are logged, never thrown into the request path. */
async function publish(channel, event, data) {
  const ably = client();
  if (!ably) return false;
  try {
    await ably.channels.get(channel).publish(event, data);
    return true;
  } catch (err) {
    console.error('[realtime] publish failed', err.message);
    return false;
  }
}

/**
 * A token request for one user, limited to their own conversations.
 * The capability list is built from the database, so a client cannot ask for a
 * channel it does not belong to.
 */
async function tokenRequestFor(userId) {
  const ably = client();
  if (!ably) return null;

  const { rows } = await query(
    `SELECT id FROM conversations WHERE user_a = $1 OR user_b = $1`,
    [userId]
  );

  const capability = { [userChannel(userId)]: ['subscribe'] };
  for (const row of rows) capability[conversationChannel(row.id)] = ['subscribe', 'publish'];

  return ably.auth.createTokenRequest({ clientId: userId, capability: JSON.stringify(capability), ttl: 60 * 60 * 1000 });
}

module.exports = { publish, tokenRequestFor, conversationChannel, userChannel, isEnabled: () => Boolean(process.env.ABLY_API_KEY) };
