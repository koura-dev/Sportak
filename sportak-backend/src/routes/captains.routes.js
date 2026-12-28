'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireRole, optionalAuth } = require('../auth/middleware');
const { asyncHandler, toInt, assertUuid } = require('../lib/http');
const { badRequest, notFound } = require('../lib/errors');
const serialize = require('../lib/serialize');

const router = express.Router();

const CAPTAIN_SELECT = `
  SELECT u.id, u.name, u.avatar_url, u.city, u.verified,
         cp.title, cp.bio, cp.category, cp.tags, cp.rating, cp.reviews_count,
         cp.trainees_count, cp.experience_years, cp.achievements,
         (SELECT MIN(p.price) FROM plans p WHERE p.captain_id = u.id AND p.active) AS price_from
    FROM users u
    JOIN captain_profiles cp ON cp.user_id = u.id
`;

/**
 * GET /api/captains — discovery list.
 * ?q=&sport=&minPrice=&maxPrice=&verified=true&sort=rating|price|new&page=&limit=
 */
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const limit = toInt(req.query.limit, 20, { min: 1, max: 50 });
    const page = toInt(req.query.page, 1, { min: 1, max: 200 });
    const offset = (page - 1) * limit;

    const where = [];
    const values = [];

    const push = (clause, value) => {
      values.push(value);
      where.push(clause.replace('?', `$${values.length}`));
    };

    if (req.query.q) {
      values.push(`%${req.query.q}%`);
      const idx = values.length;
      where.push(`(u.name ILIKE $${idx} OR cp.title ILIKE $${idx} OR cp.category ILIKE $${idx})`);
    }
    if (req.query.sport) push('cp.category = ?', req.query.sport);
    if (req.query.verified === 'true') where.push('u.verified = true');
    if (req.query.minPrice) push('EXISTS (SELECT 1 FROM plans p WHERE p.captain_id = u.id AND p.active AND p.price >= ?)', Number(req.query.minPrice));
    if (req.query.maxPrice) push('EXISTS (SELECT 1 FROM plans p WHERE p.captain_id = u.id AND p.active AND p.price <= ?)', Number(req.query.maxPrice));

    const sort = {
      rating: 'cp.rating DESC, cp.reviews_count DESC',
      price: 'price_from ASC NULLS LAST',
      new: 'cp.created_at DESC',
    }[req.query.sort] || 'cp.rating DESC, cp.reviews_count DESC';

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    values.push(limit, offset);

    const { rows } = await query(
      `${CAPTAIN_SELECT} ${whereSql} ORDER BY ${sort} LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    const countValues = values.slice(0, values.length - 2);
    const total = await query(
      `SELECT COUNT(*)::int AS total FROM users u JOIN captain_profiles cp ON cp.user_id = u.id ${whereSql}`,
      countValues
    );

    res.json({
      captains: rows.map(serialize.captainCard),
      page,
      limit,
      total: total.rows[0].total,
    });
  })
);

/** GET /api/captains/:id — public profile with plans, reviews, certificates and results. */
router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const { rows } = await query(`${CAPTAIN_SELECT} WHERE u.id = $1`, [req.params.id]);
    if (!rows[0]) throw notFound('الكابتن مش موجود');

    const [plans, reviews, certificates, results] = await Promise.all([
      query('SELECT * FROM plans WHERE captain_id = $1 AND active ORDER BY price ASC', [req.params.id]),
      query(
        `SELECT r.*, u.name AS trainee_name FROM reviews r
           JOIN users u ON u.id = r.trainee_id
          WHERE r.captain_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
        [req.params.id]
      ),
      query("SELECT * FROM captain_certificates WHERE captain_id = $1 AND status = 'approved' ORDER BY created_at", [req.params.id]),
      query('SELECT * FROM captain_results WHERE captain_id = $1 ORDER BY created_at', [req.params.id]),
    ]);

    res.json({
      captain: serialize.captainCard(rows[0]),
      plans: plans.rows.map(serialize.plan),
      reviews: reviews.rows.map(serialize.review),
      certificates: certificates.rows.map((c) => ({ id: c.id, title: c.title, fileUrl: `/api/certificates/${c.id}/file` })),
      results: results.rows.map((r) => ({ id: r.id, title: r.title, duration: r.duration, imageUrl: r.image_url })),
    });
  })
);

/** PATCH /api/captains/me — the captain edits their own public profile. */
router.patch(
  '/me',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const fields = {
      title: body.title,
      bio: body.bio,
      category: body.category,
      tags: Array.isArray(body.tags) ? body.tags : undefined,
      experience_years: body.experienceYears === undefined ? undefined : Number(body.experienceYears) || 0,
      achievements: body.achievements,
    };

    const updates = [];
    const values = [];
    for (const [column, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    }
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');

    values.push(req.user.id);
    const { rows } = await query(
      `UPDATE captain_profiles SET ${updates.join(', ')} WHERE user_id = $${values.length} RETURNING *`,
      values
    );
    if (!rows[0]) throw notFound('ملف الكابتن مش موجود');
    res.json({ profile: rows[0] });
  })
);

/** GET /api/captains/me/trainees — the captain's own trainees with a progress snapshot. */
router.get(
  '/me/trainees',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT DISTINCT ON (s.trainee_id)
              s.trainee_id, s.status, s.end_date, s.price, s.period,
              u.name, u.avatar_url, u.goal, u.phone, u.email, u.sport, u.level, u.age,
              pl.name AS plan_name,
              (SELECT row_to_json(m) FROM (
                  SELECT weight, body_fat, logged_at FROM measurements
                   WHERE trainee_id = s.trainee_id ORDER BY logged_at DESC LIMIT 1
               ) m) AS latest_measurement,
              (SELECT MIN(scheduled_at) FROM sessions
                WHERE trainee_id = s.trainee_id AND captain_id = $1
                  AND status = 'scheduled' AND scheduled_at > now()) AS next_session
         FROM subscriptions s
         JOIN users u ON u.id = s.trainee_id
         JOIN plans pl ON pl.id = s.plan_id
        WHERE s.captain_id = $1
        ORDER BY s.trainee_id, s.created_at DESC`,
      [req.user.id]
    );

    res.json({
      trainees: rows.map((r) => ({
        id: r.trainee_id,
        name: r.name,
        avatarUrl: r.avatar_url,
        goal: r.goal,
        phone: r.phone,
        email: r.email,
        sport: r.sport,
        level: r.level,
        age: r.age,
        planName: r.plan_name,
        status: r.status,
        price: Number(r.price),
        period: r.period,
        endDate: r.end_date ? new Date(r.end_date).toISOString() : null,
        latestMeasurement: r.latest_measurement || null,
        nextSession: r.next_session ? new Date(r.next_session).toISOString() : null,
      })),
    });
  })
);

/** GET /api/captains/me/dashboard — the numbers behind the captain's home screen. */
router.get(
  '/me/dashboard',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const [profile, subs, sessions, earnings, week] = await Promise.all([
      query(
        `SELECT cp.*, u.id, u.name, u.avatar_url, u.city, u.verified
           FROM captain_profiles cp JOIN users u ON u.id = cp.user_id WHERE cp.user_id = $1`,
        [req.user.id]
      ),
      query(
        `SELECT status, COUNT(*)::int AS count FROM subscriptions WHERE captain_id = $1 GROUP BY status`,
        [req.user.id]
      ),
      query(
        `SELECT COUNT(*)::int AS today
           FROM sessions
          WHERE captain_id = $1 AND status = 'scheduled'
            AND scheduled_at::date = CURRENT_DATE`,
        [req.user.id]
      ),
      query(
        `SELECT COALESCE(SUM(amount) FILTER (WHERE created_at >= date_trunc('month', now())), 0) AS this_month,
                COALESCE(SUM(amount) FILTER (WHERE created_at >= date_trunc('month', now() - interval '1 month')
                                               AND created_at < date_trunc('month', now())), 0) AS last_month,
                COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0) AS pending
           FROM payments WHERE captain_id = $1`,
        [req.user.id]
      ),
      query(
        `SELECT to_char(d, 'YYYY-MM-DD') AS day, COUNT(s.id)::int AS sessions
           FROM generate_series(CURRENT_DATE - interval '6 days', CURRENT_DATE, interval '1 day') d
           LEFT JOIN sessions s
             ON s.captain_id = $1 AND s.scheduled_at::date = d::date AND s.status <> 'cancelled'
          GROUP BY d ORDER BY d`,
        [req.user.id]
      ),
    ]);

    const byStatus = Object.fromEntries(subs.rows.map((r) => [r.status, r.count]));

    res.json({
      captain: serialize.captainCard(profile.rows[0]),
      counts: {
        activeSubscriptions: byStatus.active || 0,
        pendingRequests: byStatus.pending || 0,
        todaySessions: sessions.rows[0].today,
      },
      earnings: {
        thisMonth: Number(earnings.rows[0].this_month),
        lastMonth: Number(earnings.rows[0].last_month),
        pending: Number(earnings.rows[0].pending),
      },
      week: week.rows.map((r) => ({ day: r.day, sessions: r.sessions })),
    });
  })
);

module.exports = router;
