'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth } = require('../auth/middleware');
const { asyncHandler } = require('../lib/http');
const { badRequest } = require('../lib/errors');

const router = express.Router();

/** POST /api/devices — register (or refresh) this device's push token. */
router.post(
  '/devices',
  requireAuth,
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token || '').trim();
    const platform = String(req.body?.platform || 'android').toLowerCase();
    if (!token || token.length < 10) throw badRequest('توكن الجهاز غير صحيح');

    await query(
      `INSERT INTO device_tokens (user_id, token, platform, last_seen_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (token) DO UPDATE
         SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, last_seen_at = now()`,
      [req.user.id, token, platform]
    );
    res.status(201).json({ ok: true });
  })
);

/** DELETE /api/devices — forget this device (called on logout). */
router.delete(
  '/devices',
  requireAuth,
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token || req.query?.token || '').trim();
    if (!token) throw badRequest('توكن الجهاز مطلوب');
    await query('DELETE FROM device_tokens WHERE token = $1 AND user_id = $2', [token, req.user.id]);
    res.json({ ok: true });
  })
);

/** GET /api/devices — what this account has registered (no tokens returned). */
router.get(
  '/devices',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'SELECT platform, created_at, last_seen_at FROM device_tokens WHERE user_id = $1 ORDER BY last_seen_at DESC',
      [req.user.id]
    );
    res.json({ devices: rows.map((r) => ({ platform: r.platform, createdAt: r.created_at, lastSeenAt: r.last_seen_at })) });
  })
);

module.exports = router;
