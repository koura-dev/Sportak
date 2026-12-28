'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, optionalAuth } = require('../auth/middleware');
const { asyncHandler, assertUuid, str, toInt } = require('../lib/http');
const { badRequest, notFound } = require('../lib/errors');
const realtime = require('../lib/realtime');

const router = express.Router();

/* ------------------------------------------------------------------ exercises */

/** GET /api/exercises?q=&muscle= — the shared exercise library. */
router.get(
  '/exercises',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const values = [];
    let sql = 'SELECT * FROM exercises WHERE true';
    if (req.query.q) {
      values.push(`%${req.query.q}%`);
      sql += ` AND name ILIKE $${values.length}`;
    }
    if (req.query.muscle) {
      values.push(req.query.muscle);
      sql += ` AND muscle_group = $${values.length}`;
    }
    values.push(toInt(req.query.limit, 100, { min: 1, max: 300 }));
    sql += ` ORDER BY name LIMIT $${values.length}`;

    const { rows } = await query(sql, values);
    res.json({
      exercises: rows.map((e) => ({
        id: e.id,
        name: e.name,
        muscleGroup: e.muscle_group,
        equipment: e.equipment,
        difficulty: e.difficulty,
        description: e.description,
        videoUrl: e.video_url,
      })),
    });
  })
);

/* ------------------------------------------------------------------ favorites */

/** GET /api/favorites — the trainee's saved captains. */
router.get(
  '/favorites',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT f.id, f.captain_id, u.name, u.avatar_url, cp.title, cp.rating, cp.category
         FROM favorites f
         JOIN users u ON u.id = f.captain_id
         JOIN captain_profiles cp ON cp.user_id = f.captain_id
        WHERE f.trainee_id = $1 ORDER BY f.created_at DESC`,
      [req.user.id]
    );
    res.json({
      favorites: rows.map((r) => ({
        id: r.id,
        captainId: r.captain_id,
        name: r.name,
        avatarUrl: r.avatar_url,
        title: r.title,
        rating: Number(r.rating),
        category: r.category,
      })),
    });
  })
);

/** POST /api/favorites { captainId } */
router.post(
  '/favorites',
  requireAuth,
  asyncHandler(async (req, res) => {
    const captainId = assertUuid(req.body?.captainId, 'معرّف الكابتن');
    const { rows } = await query(
      `INSERT INTO favorites (trainee_id, captain_id) VALUES ($1, $2)
       ON CONFLICT (trainee_id, captain_id) DO NOTHING RETURNING *`,
      [req.user.id, captainId]
    );
    res.status(201).json({ ok: true, favorite: rows[0] || null });
  })
);

/** DELETE /api/favorites/:captainId */
router.delete(
  '/favorites/:captainId',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.captainId, 'معرّف الكابتن');
    await query('DELETE FROM favorites WHERE trainee_id = $1 AND captain_id = $2', [
      req.user.id,
      req.params.captainId,
    ]);
    res.json({ ok: true });
  })
);

/* -------------------------------------------------------------- notifications */

/** GET /api/notifications */
router.get(
  '/notifications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
      [req.user.id, toInt(req.query.limit, 50, { min: 1, max: 200 })]
    );
    res.json({
      notifications: rows.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        type: n.type,
        read: Boolean(n.read_at),
        createdAt: new Date(n.created_at).toISOString(),
      })),
    });
  })
);

/** POST /api/notifications/read-all */
router.post(
  '/notifications/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [req.user.id]);
    res.json({ ok: true });
  })
);

/** POST /api/notifications/:id/read */
router.post(
  '/notifications/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الإشعار');
    const { rowCount } = await query(
      'UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2 AND read_at IS NULL',
      [req.params.id, req.user.id]
    );
    if (!rowCount) {
      const exists = await query('SELECT id FROM notifications WHERE id = $1 AND user_id = $2', [
        req.params.id,
        req.user.id,
      ]);
      if (!exists.rows[0]) throw notFound('الإشعار مش موجود');
    }
    res.json({ ok: true });
  })
);

/* -------------------------------------------------------------------- reports */

/** POST /api/reports { category, subject, description } */
router.post(
  '/reports',
  requireAuth,
  asyncHandler(async (req, res) => {
    const category = str(req.body, 'category', { max: 80, label: 'نوع المشكلة' });
    const subject = str(req.body, 'subject', { max: 160, label: 'الموضوع' });
    const { rows } = await query(
      `INSERT INTO issue_reports (user_id, category, subject, description, images)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, category, subject, req.body?.description || '', Array.isArray(req.body?.images) ? req.body.images : []]
    );
    res.status(201).json({ report: { id: rows[0].id, status: rows[0].status } });
  })
);

/* -------------------------------------------------------------- device push */

/** POST /api/devices { token, platform } — registers a device for push. */
router.post(
  '/devices',
  requireAuth,
  asyncHandler(async (req, res) => {
    const token = str(req.body, 'token', { max: 400, label: 'توكن الجهاز' });
    const platform = String(req.body?.platform || 'android').slice(0, 20);
    await query(
      `INSERT INTO device_tokens (user_id, token, platform) VALUES ($1, $2, $3)
       ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, last_seen_at = now()`,
      [req.user.id, token, platform]
    );
    res.status(201).json({ ok: true });
  })
);

/** DELETE /api/devices { token } — forgets a device (sign-out). */
router.delete(
  '/devices',
  requireAuth,
  asyncHandler(async (req, res) => {
    const token = str(req.body, 'token', { max: 400, label: 'توكن الجهاز' });
    await query('DELETE FROM device_tokens WHERE token = $1 AND user_id = $2', [token, req.user.id]);
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------- realtime */

/**
 * GET /api/realtime/token
 * Mints an Ably token request for the caller, limited to the conversations they
 * are part of. The apps hand this to Ably; the membership check stays here.
 */
router.get(
  '/realtime/token',
  requireAuth,
  asyncHandler(async (req, res) => {
    const tokenRequest = await realtime.tokenRequestFor(req.user.id);
    if (!tokenRequest) {
      return res.status(503).json({
        error: { code: 'realtime_disabled', message: 'الشات اللحظي مش متظبط على السيرفر' },
      });
    }
    return res.json({ tokenRequest });
  })
);

/* ------------------------------------------------------------------- app info */

/** GET /api/config — non-secret client configuration (manual transfer numbers). */
router.get('/config', (_req, res) => {
  res.json({
    payment: {
      vodafoneCashNumber: process.env.VODAFONE_CASH_NUMBER || '',
      orangeCashNumber: process.env.ORANGE_CASH_NUMBER || '',
      etisalatCashNumber: process.env.ETISALAT_CASH_NUMBER || '',
      instapayAccount: process.env.INSTAPAY_ACCOUNT || '',
      methods: ['vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay'],
    },
    currency: 'EGP',
    version: require('../../package.json').version,
  });
});

module.exports = router;
