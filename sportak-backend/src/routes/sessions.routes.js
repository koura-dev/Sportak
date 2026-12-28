'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid, str } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

const SESSION_SELECT = `
  SELECT s.*, t.name AS trainee_name, c.name AS captain_name
    FROM sessions s
    JOIN users t ON t.id = s.trainee_id
    JOIN users c ON c.id = s.captain_id
`;

async function isCaptainOf(captainId, traineeId) {
  const { rows } = await query(
    `SELECT 1 FROM subscriptions
      WHERE captain_id = $1 AND trainee_id = $2 AND status = 'active' LIMIT 1`,
    [captainId, traineeId]
  );
  return Boolean(rows[0]);
}

/** GET /api/sessions?from=&to=&status= — the caller's schedule. */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const column = req.user.role === 'captain' ? 's.captain_id' : 's.trainee_id';
    const values = [req.user.id];
    let sql = `${SESSION_SELECT} WHERE ${column} = $1`;

    if (req.query.status) {
      values.push(String(req.query.status));
      sql += ` AND s.status = $${values.length}`;
    }
    if (req.query.from) {
      values.push(req.query.from);
      sql += ` AND s.scheduled_at >= $${values.length}`;
    }
    if (req.query.to) {
      values.push(req.query.to);
      sql += ` AND s.scheduled_at <= $${values.length}`;
    }
    sql += ' ORDER BY s.scheduled_at ASC';

    const { rows } = await query(sql, values);
    res.json({ sessions: rows.map(serialize.session) });
  })
);

/** POST /api/sessions — captain books a session for one of their active trainees. */
router.post(
  '/',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const traineeId = assertUuid(req.body?.traineeId, 'معرّف المتدرب');
    const scheduledAt = req.body?.scheduledAt;
    if (!scheduledAt || Number.isNaN(Date.parse(scheduledAt))) throw badRequest('ميعاد الجلسة غير صحيح');

    if (!(await isCaptainOf(req.user.id, traineeId))) {
      throw forbidden('المتدرب ده مش مشترك معاك باشتراك شغال');
    }

    const { rows } = await query(
      `INSERT INTO sessions (captain_id, trainee_id, title, scheduled_at, duration_minutes, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        req.user.id,
        traineeId,
        req.body?.title || 'جلسة تدريب',
        new Date(scheduledAt),
        Number(req.body?.durationMinutes) || 60,
        req.body?.notes || '',
      ]
    );

    await query(
      `INSERT INTO notifications (user_id, title, body, type)
       VALUES ($1, 'جلسة جديدة', $2, 'session')`,
      [traineeId, `الكابتن حجزلك جلسة يوم ${new Date(scheduledAt).toISOString().slice(0, 10)}`]
    );

    const full = await query(`${SESSION_SELECT} WHERE s.id = $1`, [rows[0].id]);
    res.status(201).json({ session: serialize.session(full.rows[0]) });
  })
);

/** PATCH /api/sessions/:id — either side can move, complete or cancel a session. */
router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الجلسة');
    const { rows } = await query('SELECT * FROM sessions WHERE id = $1', [req.params.id]);
    const row = rows[0];
    if (!row) throw notFound('الجلسة مش موجودة');
    if (row.captain_id !== req.user.id && row.trainee_id !== req.user.id) throw forbidden();

    const body = req.body || {};
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.scheduledAt !== undefined) {
      if (Number.isNaN(Date.parse(body.scheduledAt))) throw badRequest('ميعاد الجلسة غير صحيح');
      set('scheduled_at', new Date(body.scheduledAt));
    }
    if (body.durationMinutes !== undefined) set('duration_minutes', Number(body.durationMinutes) || 60);
    if (body.title !== undefined) set('title', str(body, 'title', { max: 120, label: 'عنوان الجلسة' }));
    if (body.notes !== undefined) set('notes', body.notes || '');
    if (body.status !== undefined) {
      if (!['scheduled', 'completed', 'cancelled', 'no_show'].includes(body.status)) {
        throw badRequest('حالة الجلسة غير صحيحة');
      }
      set('status', body.status);
    }

    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');

    values.push(req.params.id);
    await query(`UPDATE sessions SET ${updates.join(', ')} WHERE id = $${values.length}`, values);

    const full = await query(`${SESSION_SELECT} WHERE s.id = $1`, [req.params.id]);
    res.json({ session: serialize.session(full.rows[0]) });
  })
);

/** DELETE /api/sessions/:id — captain only, for a session booked by mistake. */
router.delete(
  '/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الجلسة');
    const { rows } = await query('SELECT * FROM sessions WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الجلسة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden();
    await query('DELETE FROM sessions WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

module.exports = router;
