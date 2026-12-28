'use strict';

const express = require('express');
const { query, transaction } = require('../db/pool');
const { requireAuth } = require('../auth/middleware');
const { hashPassword, verifyPassword, passwordProblem } = require('../auth/passwords');
const { asyncHandler, normalisePhone, normaliseEmail } = require('../lib/http');
const { badRequest, conflict } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

/** GET /api/me — the signed-in user plus captain details when relevant. */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const user = rows[0];
    const payload = { user: serialize.user(user) };

    if (user.role === 'captain') {
      const captain = await query(
        `SELECT cp.*, u.id, u.name, u.avatar_url, u.city, u.verified
           FROM captain_profiles cp JOIN users u ON u.id = cp.user_id
          WHERE cp.user_id = $1`,
        [user.id]
      );
      payload.captain = serialize.captainCard(captain.rows[0]);
    }

    res.json(payload);
  })
);

/** PATCH /api/me — update the caller's own profile fields. */
router.patch(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const updates = [];
    const values = [];

    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name || name.length > 120) throw badRequest('الاسم غير صحيح');
      set('name', name);
    }
    if (body.avatarUrl !== undefined) set('avatar_url', body.avatarUrl || null);
    if (body.sport !== undefined) set('sport', body.sport || null);
    if (body.city !== undefined) set('city', body.city || null);
    if (body.level !== undefined) set('level', body.level || null);
    if (body.goal !== undefined) set('goal', body.goal || null);
    if (body.age !== undefined) set('age', body.age === null ? null : Number(body.age) || null);

    if (body.instapayHandle !== undefined) {
      const handle = body.instapayHandle ? String(body.instapayHandle).trim().slice(0, 80) : null;
      set('instapay_handle', handle || null);
    }

    if (body.phone !== undefined) {
      const phone = body.phone ? normalisePhone(body.phone) : null;
      if (body.phone && !phone) throw badRequest('رقم الموبايل غير صحيح');
      if (phone) {
        const clash = await query('SELECT id FROM users WHERE phone = $1 AND id <> $2', [phone, req.user.id]);
        if (clash.rows[0]) throw conflict('الرقم ده مستخدم في حساب تاني');
      }
      set('phone', phone);
    }

    if (body.email !== undefined) {
      const email = body.email ? normaliseEmail(body.email) : null;
      if (body.email && !email) throw badRequest('الإيميل غير صحيح');
      if (email) {
        const clash = await query('SELECT id FROM users WHERE lower(email) = $1 AND id <> $2', [email, req.user.id]);
        if (clash.rows[0]) throw conflict('الإيميل ده مستخدم في حساب تاني');
      }
      set('email', email);
    }

    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');

    values.push(req.user.id);
    const { rows } = await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    res.json({ user: serialize.user(rows[0]) });
  })
);

/** POST /api/me/password — change the password (needs the current one). */
router.post(
  '/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const current = req.body?.currentPassword || '';
    const next = req.body?.newPassword || '';

    const problem = passwordProblem(next);
    if (problem) throw badRequest(problem);

    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const ok = await verifyPassword(current, rows[0]?.password_hash);
    if (!ok) throw badRequest('كلمة السر الحالية غلط');

    await query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, await hashPassword(next)]);
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [
      req.user.id,
    ]);
    res.json({ ok: true });
  })
);

/** DELETE /api/me — deletes the account and everything hanging off it. */
router.delete(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    await transaction(async (client) => {
      await client.query('DELETE FROM users WHERE id = $1', [req.user.id]);
    });
    res.json({ ok: true });
  })
);

module.exports = router;
