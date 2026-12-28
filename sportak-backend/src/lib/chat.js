'use strict';

const { query, transaction } = require('../db/pool');
const { forbidden, notFound, badRequest } = require('./errors');
const serialize = require('./serialize');

/** The conversation row if `userId` is one of its two participants. */
async function requireConversation(conversationId, userId) {
  const { rows } = await query(
    `SELECT * FROM conversations
      WHERE id = $1 AND (user_a = $2 OR user_b = $2)`,
    [conversationId, userId]
  );
  if (!rows[0]) throw notFound('المحادثة مش موجودة');
  return rows[0];
}

/** Finds the one conversation between two users, creating it if needed. */
async function findOrCreateConversation(userId, peerId) {
  if (userId === peerId) throw badRequest('مش ممكن تبدأ محادثة مع نفسك');

  const { rows: peerRows } = await query('SELECT id, name, role FROM users WHERE id = $1', [peerId]);
  if (!peerRows[0]) throw notFound('المستخدم مش موجود');

  const [a, b] = [userId, peerId].sort();
  const existing = await query('SELECT * FROM conversations WHERE user_a = $1 AND user_b = $2', [a, b]);
  if (existing.rows[0]) return existing.rows[0];

  try {
    const created = await query(
      `INSERT INTO conversations (user_a, user_b) VALUES ($1, $2) RETURNING *`,
      [a, b]
    );
    return created.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      const again = await query('SELECT * FROM conversations WHERE user_a = $1 AND user_b = $2', [a, b]);
      return again.rows[0];
    }
    throw err;
  }
}

/** Persists a message, updates the conversation preview and returns the API shape. */
async function createMessage(conversationId, senderId, text) {
  const body = String(text || '').trim();
  if (!body) throw badRequest('الرسالة فاضية');
  if (body.length > 4000) throw badRequest('الرسالة طويلة جدًا');

  return transaction(async (client) => {
    const convo = await client.query(
      `SELECT * FROM conversations WHERE id = $1 AND (user_a = $2 OR user_b = $2)`,
      [conversationId, senderId]
    );
    if (!convo.rows[0]) throw forbidden('مش من ضمن المحادثة دي');

    const inserted = await client.query(
      `INSERT INTO messages (conversation_id, sender_id, text)
       VALUES ($1, $2, $3) RETURNING *`,
      [conversationId, senderId, body]
    );

    await client.query(
      `UPDATE conversations SET last_message = $2, last_message_at = now() WHERE id = $1`,
      [conversationId, body.slice(0, 200)]
    );

    const peerId = convo.rows[0].user_a === senderId ? convo.rows[0].user_b : convo.rows[0].user_a;
    await client.query(
      `INSERT INTO notifications (user_id, title, body, type) VALUES ($1, $2, $3, 'message')`,
      [peerId, 'رسالة جديدة', body.slice(0, 120)]
    );

    return { message: serialize.message(inserted.rows[0]), peerId };
  });
}

/** Marks every message the other side sent as read. */
async function markRead(conversationId, userId) {
  await query(
    `UPDATE messages SET read_at = now()
      WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL`,
    [conversationId, userId]
  );
}

module.exports = { requireConversation, findOrCreateConversation, createMessage, markRead };
