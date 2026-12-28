'use strict';

/**
 * Writes an in-app notification and sends the matching push.
 * The push is best effort: a failed send never fails the request that
 * triggered it, and nothing is reported as delivered unless FCM accepted it.
 */
const { query } = require('../db/pool');
const { pushToUser } = require('./push');

async function notify(userId, { title, body, type = 'info', data = {} }) {
  if (!userId) return { pushed: null };
  try {
    await query(
      'INSERT INTO notifications (user_id, title, body, type) VALUES ($1, $2, $3, $4)',
      [userId, title, body, type]
    );
  } catch (err) {
    console.error('[notify] in-app insert failed:', err.message);
  }
  try {
    const pushed = await pushToUser(userId, title, body, { type, ...data });
    return { pushed };
  } catch (err) {
    console.error('[notify] push failed:', err.message);
    return { pushed: null };
  }
}

module.exports = { notify };
