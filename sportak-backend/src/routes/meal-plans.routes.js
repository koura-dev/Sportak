'use strict';

const express = require('express');
const { query, transaction } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const { notify } = require('../lib/notify');

const router = express.Router();

async function captainHasTrainee(captainId, traineeId) {
  const { rows } = await query(
    `SELECT 1 FROM subscriptions
      WHERE captain_id = $1 AND trainee_id = $2 AND status IN ('active', 'expired') LIMIT 1`,
    [captainId, traineeId]
  );
  return Boolean(rows[0]);
}

function serializePlan(row, meals, adherence) {
  return {
    id: row.id,
    captainId: row.captain_id,
    traineeId: row.trainee_id,
    captainName: row.captain_name ?? undefined,
    traineeName: row.trainee_name ?? undefined,
    title: row.title,
    notes: row.notes,
    active: row.active,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    meals,
    adherence: adherence || [],
  };
}

async function loadPlan(planId, day) {
  const { rows } = await query(
    `SELECT p.*, c.name AS captain_name, t.name AS trainee_name
       FROM meal_plans p
       JOIN users c ON c.id = p.captain_id
       JOIN users t ON t.id = p.trainee_id
      WHERE p.id = $1`,
    [planId]
  );
  const plan = rows[0];
  if (!plan) return null;

  const meals = await query('SELECT * FROM meals WHERE meal_plan_id = $1 ORDER BY order_index, created_at', [planId]);
  const mealIds = meals.rows.map((m) => m.id);
  const items = mealIds.length
    ? await query('SELECT * FROM meal_items WHERE meal_id = ANY($1::uuid[]) ORDER BY order_index, created_at', [mealIds])
    : { rows: [] };
  const adherence = mealIds.length
    ? await query('SELECT meal_id, day, status, note FROM meal_adherence WHERE plan_id = $1 AND day = COALESCE($2::date, CURRENT_DATE)', [
        planId,
        day || null,
      ])
    : { rows: [] };

  return serializePlan(
    plan,
    meals.rows.map((m) => ({
      id: m.id,
      name: m.title,
      timeLabel: m.time_label,
      orderIndex: m.order_index,
      items: items.rows
        .filter((i) => i.meal_id === m.id)
        .map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, orderIndex: i.order_index })),
    })),
    adherence.rows.map((a) => ({
      mealId: a.meal_id,
      day: a.day instanceof Date ? a.day.toISOString().slice(0, 10) : String(a.day).slice(0, 10),
      status: a.status,
      note: a.note,
    }))
  );
}

/** GET /api/meal-plans — a captain's plans, or the trainee's own. */
router.get(
  '/meal-plans',
  requireAuth,
  asyncHandler(async (req, res) => {
    const values = [];
    let sql = 'SELECT p.*, c.name AS captain_name, t.name AS trainee_name FROM meal_plans p JOIN users c ON c.id = p.captain_id JOIN users t ON t.id = p.trainee_id WHERE ';
    if (req.user.role === 'captain') {
      values.push(req.user.id);
      sql += 'p.captain_id = $1';
      if (req.query.traineeId) {
        values.push(assertUuid(req.query.traineeId, 'معرّف المتدرب'));
        sql += ` AND p.trainee_id = $${values.length}`;
      }
    } else {
      values.push(req.user.id);
      sql += 'p.trainee_id = $1 AND p.active';
    }
    sql += ' ORDER BY p.created_at DESC';

    const { rows } = await query(sql, values);
    const plans = await Promise.all(rows.map((r) => loadPlan(r.id, req.query.day)));
    res.json({ plans });
  })
);

/** GET /api/meal-plans/:id */
router.get(
  '/meal-plans/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الخطة');
    const plan = await loadPlan(req.params.id, req.query.day);
    if (!plan) throw notFound('الخطة مش موجودة');
    if (plan.captainId !== req.user.id && plan.traineeId !== req.user.id) throw forbidden();
    res.json({ plan });
  })
);

/** POST /api/meal-plans — captain creates a plan for one of their trainees. */
router.post(
  '/meal-plans',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const traineeId = assertUuid(body.traineeId, 'معرّف المتدرب');
    const title = String(body.title || '').trim();
    if (!title) throw badRequest('اسم الخطة مطلوب');
    if (!(await captainHasTrainee(req.user.id, traineeId))) throw forbidden('المتدرب ده مش من متدربينك');

    const meals = Array.isArray(body.meals) ? body.meals : [];

    const planId = await transaction(async (client) => {
      const inserted = await client.query(
        'INSERT INTO meal_plans (captain_id, trainee_id, title, notes) VALUES ($1, $2, $3, $4) RETURNING id',
        [req.user.id, traineeId, title, String(body.notes || '')]
      );
      const id = inserted.rows[0].id;
      for (const [index, meal] of meals.entries()) {
        const mealRow = await client.query(
          'INSERT INTO meals (meal_plan_id, day_name, meal_type, title, time_label, order_index) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
          [id, 'كل يوم', String(meal.type || 'meal'), String(meal.name || `وجبة ${index + 1}`), String(meal.timeLabel || ''), index]
        );
        const items = Array.isArray(meal.items) ? meal.items : [];
        for (const [itemIndex, item] of items.entries()) {
          await client.query(
            'INSERT INTO meal_items (meal_id, name, quantity, order_index) VALUES ($1, $2, $3, $4)',
            [mealRow.rows[0].id, String(item.name || ''), String(item.quantity || ''), itemIndex]
          );
        }
      }
      return id;
    });

    await notify(traineeId, {
      title: 'خطة أكل جديدة',
      body: `كابتنك بعتلك خطة أكل: ${title}`,
      type: 'info',
      data: { screen: 'MealPlan', id: planId },
    });

    res.status(201).json({ plan: await loadPlan(planId) });
  })
);

/** PATCH /api/meal-plans/:id — rename, edit notes or archive. */
router.patch(
  '/meal-plans/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الخطة');
    const { rows } = await query('SELECT * FROM meal_plans WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الخطة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden('الخطة دي مش بتاعتك');

    const body = req.body || {};
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (body.title !== undefined) set('title', String(body.title).slice(0, 160));
    if (body.notes !== undefined) set('notes', String(body.notes));
    if (body.active !== undefined) set('active', Boolean(body.active));
    if (!updates.length) throw badRequest('مفيش حاجة تتعدل');
    values.push(req.params.id);
    await query(`UPDATE meal_plans SET ${updates.join(', ')}, updated_at = now() WHERE id = $${values.length}`, values);
    res.json({ plan: await loadPlan(req.params.id) });
  })
);

/** DELETE /api/meal-plans/:id */
router.delete(
  '/meal-plans/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الخطة');
    const { rows } = await query('SELECT * FROM meal_plans WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الخطة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden('الخطة دي مش بتاعتك');
    await query('DELETE FROM meal_plans WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

/** POST /api/meal-plans/:id/meals — add a meal to a plan. */
router.post(
  '/meal-plans/:id/meals',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الخطة');
    const { rows } = await query('SELECT * FROM meal_plans WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الخطة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden('الخطة دي مش بتاعتك');

    const name = String(req.body?.name || '').trim();
    if (!name) throw badRequest('اسم الوجبة مطلوب');

    const order = await query('SELECT COALESCE(MAX(order_index), -1) + 1 AS next FROM meals WHERE meal_plan_id = $1', [req.params.id]);
    await query('INSERT INTO meals (meal_plan_id, day_name, meal_type, title, time_label, order_index) VALUES ($1, $2, $3, $4, $5, $6)', [
      req.params.id,
      'كل يوم',
      String(req.body?.type || 'meal'),
      name,
      String(req.body?.timeLabel || ''),
      order.rows[0].next,
    ]);
    res.status(201).json({ plan: await loadPlan(req.params.id) });
  })
);

/** DELETE /api/meals/:id */
router.delete(
  '/meals/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الوجبة');
    const { rows } = await query(
      'SELECT m.id, p.captain_id FROM meals m JOIN meal_plans p ON p.id = m.meal_plan_id WHERE m.id = $1',
      [req.params.id]
    );
    if (!rows[0]) throw notFound('الوجبة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden();
    await query('DELETE FROM meals WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

/** POST /api/meals/:id/items — add an item to a meal. */
router.post(
  '/meals/:id/items',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الوجبة');
    const { rows } = await query(
      'SELECT m.id, m.meal_plan_id, p.captain_id FROM meals m JOIN meal_plans p ON p.id = m.meal_plan_id WHERE m.id = $1',
      [req.params.id]
    );
    if (!rows[0]) throw notFound('الوجبة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden();

    const name = String(req.body?.name || '').trim();
    if (!name) throw badRequest('اسم المكون مطلوب');
    const order = await query('SELECT COALESCE(MAX(order_index), -1) + 1 AS next FROM meal_items WHERE meal_id = $1', [req.params.id]);
    await query('INSERT INTO meal_items (meal_id, name, quantity, order_index) VALUES ($1, $2, $3, $4)', [
      req.params.id,
      name,
      String(req.body?.quantity || ''),
      order.rows[0].next,
    ]);
    res.status(201).json({ plan: await loadPlan(rows[0].meal_plan_id) });
  })
);

/** DELETE /api/meal-items/:id */
router.delete(
  '/meal-items/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المكون');
    const { rows } = await query(
      'SELECT i.id, p.captain_id FROM meal_items i JOIN meals m ON m.id = i.meal_id JOIN meal_plans p ON p.id = m.meal_plan_id WHERE i.id = $1',
      [req.params.id]
    );
    if (!rows[0]) throw notFound('المكون مش موجود');
    if (rows[0].captain_id !== req.user.id) throw forbidden();
    await query('DELETE FROM meal_items WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

/** POST /api/meal-plans/:id/adherence — the trainee marks a meal eaten or skipped. */
router.post(
  '/meal-plans/:id/adherence',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الخطة');
    const { rows } = await query('SELECT * FROM meal_plans WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الخطة مش موجودة');
    if (rows[0].trainee_id !== req.user.id && rows[0].captain_id !== req.user.id) throw forbidden();

    const mealId = assertUuid(req.body?.mealId, 'معرّف الوجبة');
    const status = String(req.body?.status || '');
    if (!['done', 'skipped'].includes(status)) throw badRequest('الحالة لازم تكون done أو skipped');
    const day = String(req.body?.day || new Date().toISOString().slice(0, 10));

    const belongs = await query('SELECT 1 FROM meals WHERE id = $1 AND meal_plan_id = $2', [mealId, req.params.id]);
    if (!belongs.rows[0]) throw badRequest('الوجبة دي مش من الخطة');

    await query(
      `INSERT INTO meal_adherence (plan_id, meal_id, trainee_id, day, status, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (meal_id, day) DO UPDATE SET status = EXCLUDED.status, note = EXCLUDED.note`,
      [req.params.id, mealId, rows[0].trainee_id, day, status, String(req.body?.note || '')]
    );

    res.json({ plan: await loadPlan(req.params.id, day) });
  })
);

module.exports = router;
