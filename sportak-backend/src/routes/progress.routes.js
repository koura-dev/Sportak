'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth } = require('../auth/middleware');
const { asyncHandler, assertUuid, toInt } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

async function captainHasTrainee(captainId, traineeId) {
  const { rows } = await query(
    `SELECT 1 FROM subscriptions
      WHERE captain_id = $1 AND trainee_id = $2 AND status IN ('active', 'expired') LIMIT 1`,
    [captainId, traineeId]
  );
  return Boolean(rows[0]);
}

/**
 * GET /api/progress?traineeId=
 * A trainee reads their own entries; a captain reads a trainee they have a
 * subscription with.
 */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const traineeId = req.query.traineeId ? assertUuid(req.query.traineeId, 'معرّف المتدرب') : req.user.id;

    if (traineeId !== req.user.id) {
      if (req.user.role !== 'captain') throw forbidden();
      if (!(await captainHasTrainee(req.user.id, traineeId))) throw forbidden('المتدرب ده مش من متدربينك');
    }

    const limit = toInt(req.query.limit, 90, { min: 1, max: 365 });
    const { rows } = await query(
      `SELECT * FROM measurements WHERE trainee_id = $1 ORDER BY logged_at DESC LIMIT $2`,
      [traineeId, limit]
    );

    res.json({ measurements: rows.map(serialize.measurement) });
  })
);

/** POST /api/progress — the trainee logs a measurement. */
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const numeric = (field) => (body[field] === undefined || body[field] === null || body[field] === ''
      ? null
      : Number(body[field]));

    const values = {
      weight: numeric('weight'),
      height: numeric('height'),
      body_fat: numeric('bodyFat'),
      chest: numeric('chest'),
      waist: numeric('waist'),
      arms: numeric('arms'),
      thighs: numeric('thighs'),
    };

    for (const [field, value] of Object.entries(values)) {
      if (value !== null && (!Number.isFinite(value) || value < 0)) {
        throw badRequest(`قيمة «${field}» غير صحيحة`);
      }
    }
    if (Object.values(values).every((v) => v === null)) throw badRequest('سجل قياس واحد على الأقل');

    const { rows } = await query(
      `INSERT INTO measurements (trainee_id, weight, height, body_fat, chest, waist, arms, thighs, notes, logged_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, now())) RETURNING *`,
      [
        req.user.id,
        values.weight,
        values.height,
        values.body_fat,
        values.chest,
        values.waist,
        values.arms,
        values.thighs,
        body.notes || '',
        body.loggedAt ? new Date(body.loggedAt) : null,
      ]
    );

    res.status(201).json({ measurement: serialize.measurement(rows[0]) });
  })
);

/** DELETE /api/progress/:id — the trainee removes one of their entries. */
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف القياس');
    const { rows } = await query('SELECT trainee_id FROM measurements WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('القياس مش موجود');
    if (rows[0].trainee_id !== req.user.id) throw forbidden();
    await query('DELETE FROM measurements WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

module.exports = router;
