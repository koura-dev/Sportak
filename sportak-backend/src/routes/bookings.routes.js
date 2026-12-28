'use strict';

const express = require('express');
const { query, transaction } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid, toInt } = require('../lib/http');
const { badRequest, notFound, forbidden, conflict } = require('../lib/errors');
const serialize = require('../lib/serialize');
const { notify } = require('../lib/notify');

const router = express.Router();

const SLOT_MINUTES = 60;
const HORIZON_DAYS = 14;

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** Builds the bookable slots a captain's weekly availability implies, minus the taken ones. */
async function slotsFor(captainId) {
  const [availability, taken] = await Promise.all([
    query('SELECT weekday, start_time, end_time FROM captain_availability WHERE captain_id = $1 ORDER BY weekday, start_time', [captainId]),
    query(
      `SELECT scheduled_at, duration_minutes FROM sessions
        WHERE captain_id = $1 AND status IN ('pending', 'confirmed', 'scheduled')
          AND scheduled_at >= now() AND scheduled_at <= now() + interval '${HORIZON_DAYS} days'`,
      [captainId]
    ),
  ]);

  const busy = taken.rows.map((r) => ({
    start: new Date(r.scheduled_at).getTime(),
    end: new Date(r.scheduled_at).getTime() + Number(r.duration_minutes || SLOT_MINUTES) * 60000,
  }));

  const slots = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let dayOffset = 0; dayOffset < HORIZON_DAYS; dayOffset += 1) {
    const day = new Date(today.getTime() + dayOffset * 86400000);
    const weekday = day.getDay();
    for (const row of availability.rows.filter((a) => Number(a.weekday) === weekday)) {
      const [startH, startM] = String(row.start_time).split(':').map(Number);
      const [endH, endM] = String(row.end_time).split(':').map(Number);
      const cursor = new Date(day);
      cursor.setHours(startH, startM, 0, 0);
      const end = new Date(day);
      end.setHours(endH, endM, 0, 0);

      while (cursor.getTime() + SLOT_MINUTES * 60000 <= end.getTime()) {
        const start = cursor.getTime();
        const stop = start + SLOT_MINUTES * 60000;
        const inPast = start < Date.now();
        const overlaps = busy.some((b) => start < b.end && stop > b.start);
        if (!inPast && !overlaps) slots.push(new Date(start).toISOString());
        cursor.setTime(stop);
      }
    }
  }

  return slots;
}

/** GET /api/captains/:id/availability — weekly hours and the next free slots. */
router.get(
  '/captains/:id/availability',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const weekly = await query(
      'SELECT weekday, start_time, end_time FROM captain_availability WHERE captain_id = $1 ORDER BY weekday, start_time',
      [req.params.id]
    );
    res.json({
      weekly: weekly.rows.map((r) => ({ weekday: Number(r.weekday), startTime: r.start_time, endTime: r.end_time })),
      slots: await slotsFor(req.params.id),
      slotMinutes: SLOT_MINUTES,
      horizonDays: HORIZON_DAYS,
    });
  })
);

/** PUT /api/captains/me/availability — replaces the captain's weekly hours. */
router.put(
  '/captains/me/availability',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const weekly = Array.isArray(body.weekly) ? body.weekly : null;
    if (!weekly) throw badRequest('محتاجين مواعيد الأسبوع');

    const clean = [];
    for (const slot of weekly) {
      const weekday = Number(slot.weekday);
      const startTime = String(slot.startTime || '');
      const endTime = String(slot.endTime || '');
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw badRequest('يوم غير صحيح');
      if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) throw badRequest('وقت غير صحيح');
      if (endTime <= startTime) throw badRequest('وقت النهاية لازم يكون بعد البداية');
      clean.push({ weekday, startTime, endTime });
    }

    await transaction(async (client) => {
      await client.query('DELETE FROM captain_availability WHERE captain_id = $1', [req.user.id]);
      for (const slot of clean) {
        await client.query(
          'INSERT INTO captain_availability (captain_id, weekday, start_time, end_time) VALUES ($1, $2, $3, $4)',
          [req.user.id, slot.weekday, slot.startTime, slot.endTime]
        );
      }
    });

    res.json({ weekly: clean });
  })
);

/** POST /api/bookings — a trainee books a slot the captain actually offers. */
router.post(
  '/bookings',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const captainId = assertUuid(body.captainId, 'معرّف الكابتن');
    const startsAt = new Date(body.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw badRequest('ميعاد غير صحيح');
    if (startsAt.getTime() < Date.now()) throw badRequest('الميعاد ده عدّى');
    if (req.user.id === captainId) throw badRequest('مش ممكن تحجز مع نفسك');

    const subscribed = await query(
      `SELECT 1 FROM subscriptions WHERE captain_id = $1 AND trainee_id = $2 AND status = 'active' LIMIT 1`,
      [captainId, req.user.id]
    );
    if (!subscribed.rows[0]) throw forbidden('الحجز متاح للمتدربين المشتركين مع الكابتن');

    const availability = await query(
      'SELECT weekday, start_time, end_time FROM captain_availability WHERE captain_id = $1',
      [captainId]
    );
    if (!availability.rows.length) throw conflict('الكابتن لسه مضبطش مواعيده');

    const weekday = startsAt.getDay();
    const minutes = startsAt.getHours() * 60 + startsAt.getMinutes();
    const inside = availability.rows.some((row) => {
      if (Number(row.weekday) !== weekday) return false;
      const [sh, sm] = String(row.start_time).split(':').map(Number);
      const [eh, em] = String(row.end_time).split(':').map(Number);
      return minutes >= sh * 60 + sm && minutes + SLOT_MINUTES <= eh * 60 + em;
    });
    if (!inside) throw badRequest('الميعاد ده مش من مواعيد الكابتن');

    const created = await transaction(async (client) => {
      const clash = await client.query(
        `SELECT 1 FROM sessions
          WHERE captain_id = $1 AND status IN ('pending', 'confirmed', 'scheduled')
            AND scheduled_at < $2::timestamptz + interval '${SLOT_MINUTES} minutes'
            AND scheduled_at + (duration_minutes || ' minutes')::interval > $2::timestamptz
          FOR UPDATE`,
        [captainId, startsAt.toISOString()]
      );
      if (clash.rows[0]) throw conflict('الميعاد ده اتحجز خلاص');

      const traineeClash = await client.query(
        `SELECT 1 FROM sessions
          WHERE trainee_id = $1 AND status IN ('pending', 'confirmed', 'scheduled')
            AND scheduled_at < $2::timestamptz + interval '${SLOT_MINUTES} minutes'
            AND scheduled_at + (duration_minutes || ' minutes')::interval > $2::timestamptz`,
        [req.user.id, startsAt.toISOString()]
      );
      if (traineeClash.rows[0]) throw conflict('عندك حصة في نفس الميعاد');

      try {
        const inserted = await client.query(
          `INSERT INTO sessions (captain_id, trainee_id, title, scheduled_at, duration_minutes, status, notes)
           VALUES ($1, $2, $3, $4, $5, 'pending', $6) RETURNING *`,
          [captainId, req.user.id, body.title || 'حصة تدريب', startsAt.toISOString(), SLOT_MINUTES, body.notes || '']
        );
        return inserted.rows[0];
      } catch (err) {
        // Two people can pass the lock check at once; the unique index is the final word.
        if (err.code === '23505') throw conflict('الميعاد ده اتحجز خلاص');
        throw err;
      }
    });

    await notify(captainId, {
      title: 'طلب حجز جديد',
      body: `متدرب طلب حصة يوم ${startsAt.toLocaleDateString('ar-EG')}`,
      type: 'session',
      data: { screen: 'Bookings', id: created.id },
    });

    const full = await query(
      `SELECT s.*, t.name AS trainee_name, c.name AS captain_name
         FROM sessions s JOIN users t ON t.id = s.trainee_id JOIN users c ON c.id = s.captain_id
        WHERE s.id = $1`,
      [created.id]
    );
    res.status(201).json({ session: serialize.session(full.rows[0]) });
  })
);

/** GET /api/bookings — both sides see their own bookings and history. */
router.get(
  '/bookings',
  requireAuth,
  asyncHandler(async (req, res) => {
    const column = req.user.role === 'captain' ? 's.captain_id' : 's.trainee_id';
    const values = [req.user.id];
    let sql = `SELECT s.*, t.name AS trainee_name, c.name AS captain_name
                 FROM sessions s JOIN users t ON t.id = s.trainee_id JOIN users c ON c.id = s.captain_id
                WHERE ${column} = $1`;
    if (req.query.status) {
      values.push(String(req.query.status));
      sql += ` AND s.status = $${values.length}`;
    }
    if (req.query.upcoming === 'true') sql += ' AND s.scheduled_at >= now()';
    if (req.query.past === 'true') sql += ' AND s.scheduled_at < now()';
    sql += ' ORDER BY s.scheduled_at DESC LIMIT ' + toInt(req.query.limit, 50, { min: 1, max: 200 });

    const { rows } = await query(sql, values);
    res.json({ bookings: rows.map(serialize.session) });
  })
);

/** POST /api/bookings/:id/confirm — the captain confirms a pending booking. */
router.post(
  '/bookings/:id/confirm',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الحجز');
    const { rows } = await query('SELECT * FROM sessions WHERE id = $1', [req.params.id]);
    const session = rows[0];
    if (!session) throw notFound('الحجز مش موجود');
    if (session.captain_id !== req.user.id) throw forbidden('الحجز ده مش بتاعك');
    if (!['pending', 'scheduled'].includes(session.status)) throw conflict('الحجز مش في حالة انتظار');

    const updated = await query("UPDATE sessions SET status = 'confirmed' WHERE id = $1 RETURNING *", [session.id]);
    await notify(session.trainee_id, {
      title: 'الحصة اتأكدت',
      body: `الكابتن أكد حصتك يوم ${new Date(session.scheduled_at).toLocaleDateString('ar-EG')}`,
      type: 'session',
      data: { screen: 'Bookings', id: session.id },
    });
    res.json({ session: serialize.session(updated.rows[0]) });
  })
);

/** POST /api/bookings/:id/cancel — either side cancels. */
router.post(
  '/bookings/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الحجز');
    const { rows } = await query('SELECT * FROM sessions WHERE id = $1', [req.params.id]);
    const session = rows[0];
    if (!session) throw notFound('الحجز مش موجود');
    if (session.captain_id !== req.user.id && session.trainee_id !== req.user.id) throw forbidden();
    if (['cancelled', 'completed'].includes(session.status)) throw conflict('الحجز مش ممكن يتلغي');

    const updated = await query("UPDATE sessions SET status = 'cancelled' WHERE id = $1 RETURNING *", [session.id]);
    const other = session.captain_id === req.user.id ? session.trainee_id : session.captain_id;
    await notify(other, {
      title: 'حصة اتلغت',
      body: `حصة يوم ${new Date(session.scheduled_at).toLocaleDateString('ar-EG')} اتلغت`,
      type: 'session',
      data: { screen: 'Bookings', id: session.id },
    });
    res.json({ session: serialize.session(updated.rows[0]) });
  })
);

module.exports = router;
