'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid, toInt } = require('../lib/http');
const { badRequest, notFound, forbidden, conflict } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

/** GET /api/reviews?captainId= — public list of a captain's reviews. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const captainId = assertUuid(req.query.captainId, 'معرّف الكابتن');
    const limit = toInt(req.query.limit, 20, { min: 1, max: 100 });
    const { rows } = await query(
      `SELECT r.*, u.name AS trainee_name FROM reviews r
         JOIN users u ON u.id = r.trainee_id
        WHERE r.captain_id = $1 ORDER BY r.created_at DESC LIMIT $2`,
      [captainId, limit]
    );
    res.json({ reviews: rows.map(serialize.review) });
  })
);

/** POST /api/reviews { captainId, rating, comment } — only real subscribers review. */
router.post(
  '/',
  requireAuth,
  requireRole('trainee'),
  asyncHandler(async (req, res) => {
    const captainId = assertUuid(req.body?.captainId, 'معرّف الكابتن');
    const rating = Number(req.body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('التقييم من 1 لـ 5');

    const { rows: subs } = await query(
      `SELECT id FROM subscriptions
        WHERE trainee_id = $1 AND captain_id = $2 AND status IN ('active', 'expired')
        ORDER BY created_at DESC LIMIT 1`,
      [req.user.id, captainId]
    );
    if (!subs[0]) throw forbidden('تقدر تقيّم الكابتن بعد ما تشترك معاه');

    const existing = await query('SELECT id FROM reviews WHERE captain_id = $1 AND trainee_id = $2', [
      captainId,
      req.user.id,
    ]);
    if (existing.rows[0]) throw conflict('انت قيّمت الكابتن ده قبل كده');

    const { rows } = await query(
      `INSERT INTO reviews (captain_id, trainee_id, subscription_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [captainId, req.user.id, subs[0].id, rating, req.body?.comment || '']
    );

    await query(
      `INSERT INTO notifications (user_id, title, body, type) VALUES ($1, 'تقييم جديد', $2, 'review')`,
      [captainId, `وصلك تقييم ${rating} نجوم`]
    );

    const full = await query(
      `SELECT r.*, u.name AS trainee_name FROM reviews r JOIN users u ON u.id = r.trainee_id WHERE r.id = $1`,
      [rows[0].id]
    );
    res.status(201).json({ review: serialize.review(full.rows[0]) });
  })
);

/** PATCH /api/reviews/:id — the author edits their own review. */
router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف التقييم');
    const { rows } = await query('SELECT * FROM reviews WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('التقييم مش موجود');
    if (rows[0].trainee_id !== req.user.id) throw forbidden();

    const body = req.body || {};
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.rating !== undefined) {
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('التقييم من 1 لـ 5');
      set('rating', rating);
    }
    if (body.comment !== undefined) set('comment', body.comment || '');
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');

    values.push(req.params.id);
    const updated = await query(
      `UPDATE reviews SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    res.json({ review: serialize.review(updated.rows[0]) });
  })
);

module.exports = router;
