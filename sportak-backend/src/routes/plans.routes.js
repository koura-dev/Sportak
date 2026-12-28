'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireRole, optionalAuth } = require('../auth/middleware');
const { asyncHandler, assertUuid, str, toInt } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

/** GET /api/plans?captainId= — active packages, or all of the captain's own when asked. */
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const mine = req.query.mine === 'true' && req.user;
    const captainId = mine ? req.user.id : req.query.captainId;

    if (captainId) assertUuid(captainId, 'معرّف الكابتن');

    const { rows } = captainId
      ? await query(
          `SELECT * FROM plans WHERE captain_id = $1 ${mine ? '' : 'AND active'} ORDER BY price ASC`,
          [captainId]
        )
      : await query('SELECT * FROM plans WHERE active ORDER BY price ASC LIMIT $1', [
          toInt(req.query.limit, 50, { min: 1, max: 100 }),
        ]);

    res.json({ plans: rows.map(serialize.plan) });
  })
);

/** POST /api/plans — captain creates a package. */
router.post(
  '/',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = str(body, 'name', { max: 120, label: 'اسم الباقة' });
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) throw badRequest('السعر غير صحيح');

    const { rows } = await query(
      `INSERT INTO plans (captain_id, name, description, price, period, popular, discount, features, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        req.user.id,
        name,
        body.description || '',
        price,
        body.period || 'شهر واحد',
        Boolean(body.popular),
        body.discount || null,
        Array.isArray(body.features) ? body.features : [],
        body.active === undefined ? true : Boolean(body.active),
      ]
    );
    res.status(201).json({ plan: serialize.plan(rows[0]) });
  })
);

/** PATCH /api/plans/:id — owner only. */
router.patch(
  '/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الباقة');
    const { rows: owned } = await query('SELECT * FROM plans WHERE id = $1', [req.params.id]);
    if (!owned[0]) throw notFound('الباقة مش موجودة');
    if (owned[0].captain_id !== req.user.id) throw forbidden('الباقة دي مش بتاعتك');

    const body = req.body || {};
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.name !== undefined) set('name', String(body.name).trim().slice(0, 120));
    if (body.description !== undefined) set('description', body.description || '');
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) throw badRequest('السعر غير صحيح');
      set('price', price);
    }
    if (body.period !== undefined) set('period', body.period || 'شهر واحد');
    if (body.popular !== undefined) set('popular', Boolean(body.popular));
    if (body.discount !== undefined) set('discount', body.discount || null);
    if (body.features !== undefined) set('features', Array.isArray(body.features) ? body.features : []);
    if (body.active !== undefined) set('active', Boolean(body.active));

    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');

    values.push(req.params.id);
    const { rows } = await query(
      `UPDATE plans SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );
    res.json({ plan: serialize.plan(rows[0]) });
  })
);

/**
 * DELETE /api/plans/:id — removes a package that was never sold, otherwise
 * deactivates it so existing subscriptions keep working.
 */
router.delete(
  '/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الباقة');
    const { rows } = await query('SELECT * FROM plans WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الباقة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden('الباقة دي مش بتاعتك');

    const used = await query('SELECT COUNT(*)::int AS n FROM subscriptions WHERE plan_id = $1', [req.params.id]);
    if (used.rows[0].n > 0) {
      await query('UPDATE plans SET active = false WHERE id = $1', [req.params.id]);
      return res.json({ ok: true, deactivated: true });
    }

    await query('DELETE FROM plans WHERE id = $1', [req.params.id]);
    res.json({ ok: true, deleted: true });
  })
);

module.exports = router;
