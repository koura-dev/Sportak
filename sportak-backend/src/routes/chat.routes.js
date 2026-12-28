'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth } = require('../auth/middleware');
const { asyncHandler, assertUuid, toInt } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const serialize = require('../lib/serialize');
const chat = require('../lib/chat');
const realtime = require('../lib/realtime');
const { pushToUser } = require('../lib/push');

const router = express.Router();

/** GET /api/conversations — chat list with the peer, last message and unread count. */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT c.*,
              peer.id   AS peer_id,
              peer.name AS peer_name,
              peer.avatar_url AS peer_avatar_url,
              peer.role AS peer_role,
              (SELECT COUNT(*) FROM messages m
                WHERE m.conversation_id = c.id AND m.sender_id <> $1 AND m.read_at IS NULL) AS unread_count
         FROM conversations c
         JOIN users peer
           ON peer.id = CASE WHEN c.user_a = $1 THEN c.user_b ELSE c.user_a END
        WHERE c.user_a = $1 OR c.user_b = $1
        ORDER BY c.last_message_at DESC`,
      [req.user.id]
    );
    res.json({ conversations: rows.map(serialize.conversation) });
  })
);

/** POST /api/conversations { userId } — opens (or creates) the chat with someone. */
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const peerId = assertUuid(req.body?.userId, 'معرّف المستخدم');
    const row = await chat.findOrCreateConversation(req.user.id, peerId);
    res.status(201).json({ conversationId: row.id });
  })
);

/** GET /api/conversations/:id/messages?before=&limit= — newest page, oldest first. */
router.get(
  '/:id/messages',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المحادثة');
    await chat.requireConversation(req.params.id, req.user.id);

    const limit = toInt(req.query.limit, 50, { min: 1, max: 100 });
    const values = [req.params.id];
    let sql = 'SELECT * FROM messages WHERE conversation_id = $1';

    if (req.query.before) {
      values.push(req.query.before);
      sql += ` AND created_at < $${values.length}`;
    }
    values.push(limit);
    sql += ` ORDER BY created_at DESC LIMIT $${values.length}`;

    const { rows } = await query(sql, values);
    res.json({ messages: rows.map(serialize.message).reverse() });
  })
);

/** POST /api/conversations/:id/messages { text } */
router.post(
  '/:id/messages',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المحادثة');
    const text = req.body?.text;
    if (!text || !String(text).trim()) throw badRequest('الرسالة فاضية');

    const { message, peerId } = await chat.createMessage(req.params.id, req.user.id, text);

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${req.params.id}`).emit('message:new', message);
      io.to(`user:${peerId}`).emit('conversation:updated', {
        conversationId: req.params.id,
        lastMessage: message.text.slice(0, 200),
        lastMessageAt: message.createdAt,
      });
    }
    // Same events over Ably, for hosts without a long-lived process.
    await realtime.publish(realtime.conversationChannel(req.params.id), 'message:new', message);
    await realtime.publish(realtime.userChannel(peerId), 'conversation:updated', {
      conversationId: req.params.id,
      lastMessage: message.text.slice(0, 200),
      lastMessageAt: message.createdAt,
    });

    // A push for the message, so it lands when the app is closed.
    pushToUser(peerId, req.user.name || 'رسالة جديدة', message.text.slice(0, 140), {
      type: 'message',
      screen: 'ChatThread',
      id: req.params.id,
    }).catch((err) => console.error('[chat] push failed:', err.message));

    res.status(201).json({ message });
  })
);

/** POST /api/conversations/:id/read — marks the peer's messages as read. */
router.post(
  '/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المحادثة');
    const convo = await chat.requireConversation(req.params.id, req.user.id);
    await chat.markRead(req.params.id, req.user.id);

    const io = req.app.get('io');
    if (io) {
      const peerId = convo.user_a === req.user.id ? convo.user_b : convo.user_a;
      io.to(`user:${peerId}`).emit('messages:read', { conversationId: req.params.id, readerId: req.user.id });
    }
    const peer = convo.user_a === req.user.id ? convo.user_b : convo.user_a;
    await realtime.publish(realtime.userChannel(peer), 'messages:read', {
      conversationId: req.params.id,
      readerId: req.user.id,
    });

    res.json({ ok: true });
  })
);

module.exports = router;
