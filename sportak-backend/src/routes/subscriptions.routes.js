'use strict';

const express = require('express');
const { query, transaction } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid } = require('../lib/http');
const { badRequest, notFound, forbidden, conflict } = require('../lib/errors');
const { subscriptionWindow } = require('../lib/period');
const serialize = require('../lib/serialize');
const { pushToUser } = require('../lib/push');

const router = express.Router();

const SUB_SELECT = `
  SELECT s.*,
         t.name AS trainee_name,
         c.name AS captain_name,
         p.name AS plan_name
    FROM subscriptions s
    JOIN users t ON t.id = s.trainee_id
    JOIN users c ON c.id = s.captain_id
    JOIN plans p ON p.id = s.plan_id
`;

/**
 * POST /api/subscriptions — a trainee asks to join a captain's package.
 * Creates the pending subscription plus its pending payment record.
 */
router.post(
  '/',
  requireAuth,
  requireRole('trainee'),
  asyncHandler(async (req, res) => {
    const planId = assertUuid(req.body?.planId, 'معرّف الباقة');
    const method = req.body?.paymentMethod || 'vodafone_cash';
    if (!['vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay'].includes(method)) {
      throw badRequest('طريقة الدفع غير مدعومة');
    }

    // Manual transfer: the trainee must leave a transfer reference or a
    // screenshot, otherwise the captain has nothing to check the payment against.
    const receiptUrl = typeof req.body?.receiptUrl === 'string' ? req.body.receiptUrl : null;
    const reference = typeof req.body?.reference === 'string' ? req.body.reference.trim() : '';
    if (receiptUrl && receiptUrl.length > 2_000_000) throw badRequest('صورة التحويل كبيرة جداً');
    if (!receiptUrl && !reference) throw badRequest('لازم رقم عملية التحويل أو صورة الإيصال');

    const { rows: planRows } = await query('SELECT * FROM plans WHERE id = $1', [planId]);
    const plan = planRows[0];
    if (!plan) throw notFound('الباقة مش موجودة');
    if (!plan.active) throw conflict('الباقة دي مش متاحة دلوقتي');

    // The captain must actually accept this method, and the money goes to their number.
    const offered = await query(
      `SELECT account_number FROM captain_payment_methods WHERE captain_id = $1 AND method = $2`,
      [plan.captain_id, method]
    );
    if (!offered.rows[0]) throw badRequest('الكابتن مش بيقبل طريقة الدفع دي');

    const already = await query(
      `SELECT id FROM subscriptions
        WHERE trainee_id = $1 AND plan_id = $2 AND status IN ('pending', 'active')`,
      [req.user.id, planId]
    );
    if (already.rows[0]) throw conflict('عندك طلب أو اشتراك شغال على الباقة دي');

    const pushAfterCommit = [];
    const subscription = await transaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO subscriptions (trainee_id, captain_id, plan_id, status, price, period, payment_method, receipt_url, note)
         VALUES ($1, $2, $3, 'pending', $4, $5, $6, $7, $8) RETURNING *`,
        [
          req.user.id,
          plan.captain_id,
          plan.id,
          plan.price,
          plan.period,
          method,
          receiptUrl,
          [reference, req.body?.note || ''].filter(Boolean).join(' · '),
        ]
      );

      await client.query(
        `INSERT INTO payments (subscription_id, trainee_id, captain_id, amount, method, account_number, receipt_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          inserted.rows[0].id,
          req.user.id,
          plan.captain_id,
          plan.price,
          method,
          offered.rows[0].account_number,
          receiptUrl,
        ]
      );

      await client.query(
        `INSERT INTO notifications (user_id, title, body, type)
         VALUES ($1, $2, $3, 'subscription')`,
        [plan.captain_id, 'طلب اشتراك جديد', `عندك طلب جديد على ${plan.name}`]
      );
      pushAfterCommit.push({
        userId: plan.captain_id,
        title: 'طلب اشتراك جديد',
        body: `عندك طلب جديد على ${plan.name}`,
        data: { screen: 'Requests', id: plan.id },
      });

      return inserted.rows[0];
    });

    for (const message of pushAfterCommit) {
      pushToUser(message.userId, message.title, message.body, message.data).catch(() => {});
    }

    const { rows } = await query(`${SUB_SELECT} WHERE s.id = $1`, [subscription.id]);
    res.status(201).json({ subscription: serialize.subscription(rows[0]) });
  })
);

/** GET /api/subscriptions?status= — the caller's subscriptions, either side. */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const column = req.user.role === 'captain' ? 's.captain_id' : 's.trainee_id';
    const values = [req.user.id];
    let sql = `${SUB_SELECT} WHERE ${column} = $1`;

    if (req.query.status) {
      values.push(String(req.query.status));
      sql += ` AND s.status = $${values.length}`;
    }
    sql += ' ORDER BY s.created_at DESC';

    const { rows } = await query(sql, values);
    res.json({ subscriptions: rows.map(serialize.subscription) });
  })
);

/** GET /api/subscriptions/:id */
router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الاشتراك');
    const { rows } = await query(`${SUB_SELECT} WHERE s.id = $1`, [req.params.id]);
    if (!rows[0]) throw notFound('الاشتراك مش موجود');
    if (rows[0].trainee_id !== req.user.id && rows[0].captain_id !== req.user.id) {
      throw forbidden();
    }
    res.json({ subscription: serialize.subscription(rows[0]) });
  })
);

/** POST /api/subscriptions/:id/approve — captain accepts, subscription goes active. */
router.post(
  '/:id/approve',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الاشتراك');
    const { rows } = await query('SELECT * FROM subscriptions WHERE id = $1', [req.params.id]);
    const sub = rows[0];
    if (!sub) throw notFound('الاشتراك مش موجود');
    if (sub.captain_id !== req.user.id) throw forbidden('الاشتراك ده مش بتاعك');
    if (sub.status !== 'pending') throw conflict('الاشتراك مش في حالة انتظار');
    const pushAfterCommit = [];

    const { startDate, endDate } = subscriptionWindow(sub.period);

    await transaction(async (client) => {
      await client.query(
        `UPDATE subscriptions
            SET status = 'active', start_date = $2, end_date = $3
          WHERE id = $1`,
        [sub.id, startDate, endDate]
      );
      await client.query(
        `UPDATE payments SET status = 'verified', verified_at = now()
          WHERE subscription_id = $1 AND status = 'pending'`,
        [sub.id]
      );
      await client.query(
        `INSERT INTO notifications (user_id, title, body, type)
         VALUES ($1, 'تم تفعيل اشتراكك', 'الكابتن قبل طلبك، اشتراكك شغال دلوقتي', 'subscription')`,
        [sub.trainee_id]
      );
      pushAfterCommit.push({
        userId: sub.trainee_id,
        title: 'تم تفعيل اشتراكك',
        body: 'الكابتن قبل طلبك، اشتراكك شغال دلوقتي',
        data: { screen: 'Subscriptions', id: sub.id },
      });
    });

    for (const message of pushAfterCommit) {
      pushToUser(message.userId, message.title, message.body, message.data).catch(() => {});
    }

    const fresh = await query(`${SUB_SELECT} WHERE s.id = $1`, [sub.id]);
    res.json({ subscription: serialize.subscription(fresh.rows[0]) });
  })
);

/** POST /api/subscriptions/:id/reject — captain declines a pending request. */
router.post(
  '/:id/reject',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الاشتراك');
    const { rows } = await query('SELECT * FROM subscriptions WHERE id = $1', [req.params.id]);
    const sub = rows[0];
    if (!sub) throw notFound('الاشتراك مش موجود');
    if (sub.captain_id !== req.user.id) throw forbidden('الاشتراك ده مش بتاعك');
    if (sub.status !== 'pending') throw conflict('الاشتراك مش في حالة انتظار');
    const pushAfterCommit = [];

    await transaction(async (client) => {
      await client.query(`UPDATE subscriptions SET status = 'rejected' WHERE id = $1`, [sub.id]);
      await client.query(
        `UPDATE payments SET status = 'rejected' WHERE subscription_id = $1 AND status = 'pending'`,
        [sub.id]
      );
      await client.query(
        `INSERT INTO notifications (user_id, title, body, type)
         VALUES ($1, 'الطلب مرفوض', $2, 'subscription')`,
        [sub.trainee_id, req.body?.reason || 'الكابتن رفض الطلب دلوقتي'],
      );
      pushAfterCommit.push({
        userId: sub.trainee_id,
        title: 'الطلب مرفوض',
        body: req.body?.reason || 'الكابتن رفض الطلب دلوقتي',
        data: { screen: 'Subscriptions', id: sub.id },
      });
    });

    for (const message of pushAfterCommit) {
      pushToUser(message.userId, message.title, message.body, message.data).catch(() => {});
    }

    const fresh = await query(`${SUB_SELECT} WHERE s.id = $1`, [sub.id]);
    res.json({ subscription: serialize.subscription(fresh.rows[0]) });
  })
);

/** POST /api/subscriptions/:id/cancel — the trainee cancels their own subscription. */
router.post(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الاشتراك');
    const { rows } = await query('SELECT * FROM subscriptions WHERE id = $1', [req.params.id]);
    const sub = rows[0];
    if (!sub) throw notFound('الاشتراك مش موجود');
    if (sub.trainee_id !== req.user.id) throw forbidden('الاشتراك ده مش بتاعك');
    if (['cancelled', 'rejected', 'expired'].includes(sub.status)) throw conflict('الاشتراك مقفول خلاص');

    await query(`UPDATE subscriptions SET status = 'cancelled' WHERE id = $1`, [sub.id]);
    const fresh = await query(`${SUB_SELECT} WHERE s.id = $1`, [sub.id]);
    res.json({ subscription: serialize.subscription(fresh.rows[0]) });
  })
);

/** GET /api/subscriptions/:id/payments — payment history for one subscription. */
router.get(
  '/:id/payments',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الاشتراك');
    const { rows: subRows } = await query('SELECT * FROM subscriptions WHERE id = $1', [req.params.id]);
    const sub = subRows[0];
    if (!sub) throw notFound('الاشتراك مش موجود');
    if (sub.trainee_id !== req.user.id && sub.captain_id !== req.user.id) throw forbidden();

    const { rows } = await query(
      'SELECT * FROM payments WHERE subscription_id = $1 ORDER BY created_at DESC',
      [sub.id]
    );
    res.json({
      payments: rows.map((p) => ({
        id: p.id,
        subscriptionId: p.subscription_id,
        amount: Number(p.amount),
        method: p.method,
        status: p.status,
        receiptUrl: p.receipt_url,
        verifiedAt: p.verified_at ? new Date(p.verified_at).toISOString() : null,
        createdAt: new Date(p.created_at).toISOString(),
      })),
    });
  })
);

module.exports = router;
