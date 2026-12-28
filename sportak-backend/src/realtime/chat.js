'use strict';

/**
 * Socket.IO chat.
 *
 * The client connects with its access token in `handshake.auth.token`.
 * Every message is persisted through the same helper the REST route uses, so
 * there is one write path and one set of authorisation checks.
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const chat = require('../lib/chat');

function attachRealtime(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) return next(new Error('unauthorized'));
    try {
      const payload = jwt.verify(token, config.jwt.accessSecret);
      socket.user = { id: payload.sub, role: payload.role };
      return next();
    } catch (_) {
      return next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);

    socket.on('conversation:join', async ({ conversationId } = {}, ack) => {
      try {
        await chat.requireConversation(conversationId, socket.user.id);
        socket.join(`conversation:${conversationId}`);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('conversation:leave', ({ conversationId } = {}) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('message:send', async (payload = {}, ack) => {
      try {
        const { conversationId, text } = payload;
        const { message, peerId } = await chat.createMessage(conversationId, socket.user.id, text);

        io.to(`conversation:${conversationId}`).emit('message:new', message);
        io.to(`user:${peerId}`).emit('conversation:updated', {
          conversationId,
          lastMessage: message.text.slice(0, 200),
          lastMessageAt: message.createdAt,
        });
        ack?.({ ok: true, message });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('message:read', async ({ conversationId } = {}, ack) => {
      try {
        const convo = await chat.requireConversation(conversationId, socket.user.id);
        await chat.markRead(conversationId, socket.user.id);
        const peerId = convo.user_a === socket.user.id ? convo.user_b : convo.user_a;
        io.to(`user:${peerId}`).emit('messages:read', { conversationId, readerId: socket.user.id });
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('typing', ({ conversationId, isTyping } = {}) => {
      socket.to(`conversation:${conversationId}`).emit('typing', {
        conversationId,
        userId: socket.user.id,
        isTyping: Boolean(isTyping),
      });
    });
  });
}

module.exports = { attachRealtime };
