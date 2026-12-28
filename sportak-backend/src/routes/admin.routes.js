'use strict';

/**
 * The admin dashboard API.
 *
 * Everything under /api/admin is staff-only: requireAdmin re-reads the staff row
 * and its role on every request, and each endpoint names the permission it needs.
 * Every mutation is written to admin_audit_log through recordAudit().
 */

const express = require('express');
const { query, transaction } = require('../db/pool');
const { asyncHandler, toInt, assertUuid } = require('../lib/http');
const { badRequest, notFound, conflict, forbidden } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');
const { requireAdmin, requirePermission, signAdminToken, loadAdmin } = require('../admin/auth');
const { GROUPS, ALL_KEYS, normalisePermissions } = require('../admin/permissions');
const { hashPassword, verifyPassword, passwordProblem } = require('../auth/passwords');
const push = require('../lib/push');
const config = require('../config');

const router = express.Router();

/* ------------------------------------------------------------------ helpers */

const iso = (value) => (value ? new Date(value).toISOString() : null);
const num = (value) => (value === null || value === undefined ? null : Number(value));

function paging(req, defaultLimit = 20) {
  const limit = toInt(req.query.limit, defaultLimit, { min: 1, max: 100 });
  const page = toInt(req.query.page, 1, { min: 1, max: 5000 });
  return { limit, page, offset: (page - 1) * limit };
}

function like(value) {
  return `%${String(value || '').trim()}%`;
}

/** Reads a trimmed string field from a body, with a length cap. */
function text(body, field, { required = false, max = 500, label } = {}) {
  const raw = body?.[field];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value && required) throw badRequest(`الحقل «${label || field}» مطلوب`);
  if (value.length > max) throw badRequest(`الحقل «${label || field}» أطول من المسموح`);
  return value;
}

function bool(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

/** Notifies a user in-app and, when FCM is configured, on their devices. */
async function notifyUser(userId, title, body, type = 'info', data = {}) {
  if (!userId) return;
  try {
    await query('INSERT INTO notifications (user_id, title, body, type) VALUES ($1, $2, $3, $4)', [
      userId,
      String(title).slice(0, 160),
      String(body || '').slice(0, 1000),
      ['info', 'message', 'subscription', 'session', 'review'].includes(type) ? type : 'info',
    ]);
  } catch (err) {
    console.error('[admin] notification failed:', err.message);
  }
  push.pushToUser(userId, title, body, data).catch(() => {});
}

/** Turns the free-text Arabic period on a plan into days. */
function periodDays(period) {
  const value = String(period || '');
  if (/سنة|سنوي|12/.test(value)) return 365;
  if (/6|ست/.test(value)) return 180;
  if (/3|تلات|ثلاث/.test(value)) return 90;
  if (/أسبوع|اسبوع/.test(value)) return 7;
  return 30;
}

function pageMeta(total, { limit, page }) {
  return { page, limit, total: Number(total || 0), pages: Math.max(1, Math.ceil(Number(total || 0) / limit)) };
}

function adminPayload(admin) {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    lastLoginAt: iso(admin.lastLoginAt),
  };
}

/* --------------------------------------------------------------------- auth */

/** POST /api/admin/auth/login */
router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const email = text(req.body, 'email', { required: true, max: 160 }).toLowerCase();
    const password = String(req.body?.password || '');
    if (!password) throw badRequest('كلمة السر مطلوبة');

    const { rows } = await query(
      `SELECT a.*, r.key AS role_key, r.name_ar AS role_name_ar, r.name_en AS role_name_en, r.permissions, r.is_system
         FROM admin_users a JOIN admin_roles r ON r.id = a.role_id
        WHERE lower(a.email) = $1`,
      [email]
    );
    const row = rows[0];
    const ok = row ? await verifyPassword(password, row.password_hash) : false;
    if (!row || !ok) {
      await recordAudit({ admin: null, ip: req.ip, headers: req.headers }, {
        action: 'admin.login_failed',
        entity: 'admin',
        summary: `محاولة دخول فاشلة: ${email}`,
      });
      throw badRequest('الإيميل أو كلمة السر غلط');
    }
    if (!row.active) throw forbidden('الحساب ده موقوف');

    await query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [row.id]);
    const admin = {
      id: row.id,
      name: row.name,
      email: row.email,
      lastLoginAt: new Date(),
      role: {
        id: row.role_id,
        key: row.role_key,
        nameAr: row.role_name_ar,
        nameEn: row.role_name_en,
        permissions: row.permissions || [],
        isSystem: row.is_system,
      },
    };
    req.admin = admin;
    await recordAudit(req, { action: 'admin.login', entity: 'admin', entityId: row.id, summary: 'دخول للوحة الإدارة' });

    const token = signAdminToken(row, { key: row.role_key });
    res.json({ token, admin: adminPayload(admin), expiresIn: config.admin.ttl });
  })
);

/**
 * POST /api/admin/auth/bootstrap — creates the first owner account.
 * Open only while no staff account exists, so a fresh database can be claimed
 * once and never again.
 */
router.post(
  '/auth/bootstrap',
  asyncHandler(async (req, res) => {
    const { rows: countRows } = await query('SELECT count(*)::int AS n FROM admin_users');
    if (countRows[0].n > 0) throw notFound('اللوحة متظبطة بالفعل');

    const name = text(req.body, 'name', { required: true, max: 120 });
    const email = text(req.body, 'email', { required: true, max: 160 }).toLowerCase();
    const password = String(req.body?.password || '');
    const problem = passwordProblem(password);
    if (problem) throw badRequest(problem);

    const { rows: roleRows } = await query("SELECT * FROM admin_roles WHERE key = 'owner'");
    if (!roleRows[0]) throw badRequest('أدوار الإدارة مش متظبطة: شغل الترحيلات الأول');

    const { rows } = await query(
      `INSERT INTO admin_users (name, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4) RETURNING id, name, email`,
      [name, email, await hashPassword(password), roleRows[0].id]
    );
    req.admin = { id: rows[0].id, name, role: { key: 'owner' } };
    await recordAudit(req, {
      action: 'admin.bootstrap',
      entity: 'admin',
      entityId: rows[0].id,
      summary: 'إنشاء حساب المالك الأول',
    });

    const admin = await loadAdmin(rows[0].id);
    res.status(201).json({ token: signAdminToken(rows[0], admin.role), admin: adminPayload(admin) });
  })
);

/** Everything below needs a staff session. */
router.use(requireAdmin);

/** GET /api/admin/me */
router.get('/me', asyncHandler(async (req, res) => {
  res.json({ admin: adminPayload(req.admin), permissions: req.admin.role.permissions });
}));

/** POST /api/admin/auth/password */
router.post(
  '/auth/password',
  asyncHandler(async (req, res) => {
    const current = String(req.body?.currentPassword || '');
    const next = String(req.body?.newPassword || '');
    const problem = passwordProblem(next);
    if (problem) throw badRequest(problem);
    const { rows } = await query('SELECT password_hash FROM admin_users WHERE id = $1', [req.admin.id]);
    if (!(await verifyPassword(current, rows[0]?.password_hash))) throw badRequest('كلمة السر الحالية غلط');
    await query('UPDATE admin_users SET password_hash = $2, updated_at = now() WHERE id = $1', [
      req.admin.id,
      await hashPassword(next),
    ]);
    await recordAudit(req, { action: 'admin.password_changed', entity: 'admin', entityId: req.admin.id, summary: 'تغيير كلمة السر' });
    res.json({ ok: true });
  })
);

/** GET /api/admin/permissions — the catalogue the role editor renders. */
router.get('/permissions', asyncHandler(async (_req, res) => {
  res.json({ groups: GROUPS, all: ALL_KEYS });
}));

/* ---------------------------------------------------------------- dashboard */

/** GET /api/admin/overview — the numbers the landing page shows. */
router.get(
  '/overview',
  requirePermission('dashboard.view'),
  asyncHandler(async (_req, res) => {
    const [counts, money, series, attention, activity, sports] = await Promise.all([
      query(`
        SELECT
          (SELECT count(*)::int FROM users WHERE role = 'trainee') AS trainees,
          (SELECT count(*)::int FROM users WHERE role = 'captain') AS captains,
          (SELECT count(*)::int FROM captain_profiles WHERE verification_status = 'pending') AS captains_pending,
          (SELECT count(*)::int FROM captain_certificates WHERE status = 'pending') AS certificates_pending,
          (SELECT count(*)::int FROM subscriptions WHERE status = 'active') AS subscriptions_active,
          (SELECT count(*)::int FROM subscriptions WHERE status = 'pending') AS subscriptions_pending,
          (SELECT count(*)::int FROM payments WHERE status IN ('pending', 'under_review')) AS payments_pending,
          (SELECT count(*)::int FROM issue_reports WHERE status IN ('open', 'in_progress')) AS complaints_open,
          (SELECT count(*)::int FROM content_reports WHERE status IN ('open', 'in_review')) AS reports_open,
          (SELECT count(*)::int FROM sessions WHERE status = 'scheduled' AND scheduled_at >= now()) AS bookings_upcoming,
          (SELECT count(*)::int FROM users WHERE suspended_at IS NOT NULL) AS suspended
      `),
      query(`
        SELECT
          COALESCE(SUM(amount) FILTER (WHERE status = 'verified'), 0)::numeric AS revenue_total,
          COALESCE(SUM(amount) FILTER (WHERE status = 'verified' AND created_at >= now() - interval '30 days'), 0)::numeric AS revenue_30d,
          COALESCE(SUM(amount) FILTER (WHERE status = 'verified' AND created_at >= now() - interval '7 days'), 0)::numeric AS revenue_7d
        FROM payments
      `),
      query(`
        SELECT d::date AS day,
               (SELECT count(*)::int FROM users u WHERE u.role = 'trainee' AND u.created_at::date = d::date) AS trainees,
               (SELECT count(*)::int FROM users u WHERE u.role = 'captain' AND u.created_at::date = d::date) AS captains,
               (SELECT COALESCE(SUM(p.amount), 0)::numeric FROM payments p WHERE p.status = 'verified' AND p.created_at::date = d::date) AS revenue
          FROM generate_series(now() - interval '13 days', now(), interval '1 day') d
         ORDER BY day
      `),
      query(`
        SELECT * FROM (
          SELECT 'payment'::text AS kind, p.id, p.amount::numeric AS amount, p.status::text AS status, p.created_at,
                 u.name AS subject, p.method::text AS extra
            FROM payments p JOIN users u ON u.id = p.trainee_id
           WHERE p.status IN ('pending', 'under_review')
           ORDER BY p.created_at ASC LIMIT 5
        ) a
        UNION ALL
        SELECT * FROM (
          SELECT 'certificate'::text AS kind, c.id, NULL::numeric AS amount, c.status::text AS status, c.created_at,
                 u.name AS subject, c.title AS extra
            FROM captain_certificates c JOIN users u ON u.id = c.captain_id
           WHERE c.status = 'pending'
           ORDER BY c.created_at ASC LIMIT 5
        ) b
        UNION ALL
        SELECT * FROM (
          SELECT 'captain'::text AS kind, u.id, NULL::numeric AS amount, cp.verification_status AS status, u.created_at,
                 u.name AS subject, cp.category AS extra
            FROM users u JOIN captain_profiles cp ON cp.user_id = u.id
           WHERE cp.verification_status = 'pending'
           ORDER BY u.created_at ASC LIMIT 5
        ) c
      `),
      query(`SELECT id, admin_name, admin_role, action, entity, summary, created_at FROM admin_audit_log ORDER BY created_at DESC LIMIT 12`),
      query(`
        SELECT cp.category AS sport, count(*)::int AS captains
          FROM captain_profiles cp GROUP BY cp.category ORDER BY captains DESC LIMIT 8
      `),
    ]);

    res.json({
      counts: counts.rows[0],
      money: {
        revenueTotal: num(money.rows[0].revenue_total),
        revenue30d: num(money.rows[0].revenue_30d),
        revenue7d: num(money.rows[0].revenue_7d),
      },
      series: series.rows.map((r) => ({
        day: r.day instanceof Date ? r.day.toISOString().slice(0, 10) : String(r.day).slice(0, 10),
        trainees: r.trainees,
        captains: r.captains,
        revenue: num(r.revenue),
      })),
      attention: attention.rows.map((r) => ({
        kind: r.kind,
        id: r.id,
        subject: r.subject,
        extra: r.extra,
        status: r.status,
        amount: r.amount === null ? null : num(r.amount),
        createdAt: iso(r.created_at),
      })),
      activity: activity.rows.map((r) => ({
        id: r.id,
        admin: r.admin_name,
        role: r.admin_role,
        action: r.action,
        entity: r.entity,
        summary: r.summary,
        createdAt: iso(r.created_at),
      })),
      sports: sports.rows.map((r) => ({ sport: r.sport || '—', captains: r.captains })),
    });
  })
);

/* ------------------------------------------------------------------ trainees */

/** GET /api/admin/trainees — searchable list with spend and subscription counts. */
router.get(
  '/trainees',
  requirePermission('trainees.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = "WHERE u.role = 'trainee'";
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (u.name ILIKE $${values.length} OR u.phone ILIKE $${values.length} OR u.email ILIKE $${values.length})`;
    }
    if (req.query.status === 'suspended') where += ' AND u.suspended_at IS NOT NULL';
    if (req.query.status === 'active') where += ' AND u.suspended_at IS NULL';
    if (req.query.status === 'verified') where += ' AND u.verified = true';

    const total = await query(`SELECT count(*)::int AS n FROM users u ${where}`, values);
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT u.id, u.name, u.phone, u.email, u.city, u.sport, u.verified, u.suspended_at, u.created_at,
              (SELECT count(*)::int FROM subscriptions s WHERE s.trainee_id = u.id AND s.status = 'active') AS active_subs,
              (SELECT COALESCE(SUM(p.amount), 0)::numeric FROM payments p WHERE p.trainee_id = u.id AND p.status = 'verified') AS paid
         FROM users u ${where}
        ORDER BY u.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      trainees: rows.map((r) => ({
        id: r.id,
        name: r.name,
        phone: r.phone,
        email: r.email,
        city: r.city,
        sport: r.sport,
        verified: r.verified,
        suspended: Boolean(r.suspended_at),
        activeSubscriptions: r.active_subs,
        paidTotal: num(r.paid),
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** GET /api/admin/trainees/:id — the whole file for one trainee. */
router.get(
  '/trainees/:id',
  requirePermission('trainees.view'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المتدرب');
    const { rows } = await query("SELECT * FROM users WHERE id = $1 AND role = 'trainee'", [req.params.id]);
    const user = rows[0];
    if (!user) throw notFound('المتدرب مش موجود');

    const [subs, measures, reviews, complaints, bookings, plans] = await Promise.all([
      query(
        `SELECT s.*, c.name AS captain_name, pl.name AS plan_name
           FROM subscriptions s
           JOIN users c ON c.id = s.captain_id
           LEFT JOIN plans pl ON pl.id = s.plan_id
          WHERE s.trainee_id = $1 ORDER BY s.created_at DESC LIMIT 50`,
        [user.id]
      ),
      query('SELECT * FROM measurements WHERE trainee_id = $1 ORDER BY logged_at DESC LIMIT 30', [user.id]),
      query(
        `SELECT r.*, c.name AS captain_name FROM reviews r JOIN users c ON c.id = r.captain_id
          WHERE r.trainee_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
        [user.id]
      ),
      query('SELECT id, category, subject, status, priority, created_at FROM issue_reports WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20', [user.id]),
      query(
        `SELECT s.*, c.name AS captain_name FROM sessions s JOIN users c ON c.id = s.captain_id
          WHERE s.trainee_id = $1 ORDER BY s.scheduled_at DESC LIMIT 20`,
        [user.id]
      ),
      query(
        `SELECT mp.id, mp.title, mp.created_at, c.name AS captain_name FROM meal_plans mp JOIN users c ON c.id = mp.captain_id
          WHERE mp.trainee_id = $1 ORDER BY mp.created_at DESC LIMIT 10`,
        [user.id]
      ),
    ]);

    res.json({
      trainee: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        city: user.city,
        sport: user.sport,
        level: user.level,
        goal: user.goal,
        age: user.age,
        verified: user.verified,
        emailVerified: Boolean(user.email_verified_at),
        suspended: Boolean(user.suspended_at),
        suspensionReason: user.suspension_reason,
        createdAt: iso(user.created_at),
      },
      subscriptions: subs.rows.map((r) => ({
        id: r.id,
        captainName: r.captain_name,
        planName: r.plan_name,
        status: r.status,
        price: num(r.price),
        period: r.period,
        startDate: iso(r.start_date),
        endDate: iso(r.end_date),
        paymentMethod: r.payment_method,
        createdAt: iso(r.created_at),
      })),
      measurements: measures.rows.map((r) => ({
        id: r.id,
        weight: num(r.weight),
        height: num(r.height),
        bodyFat: num(r.body_fat),
        waist: num(r.waist),
        loggedAt: iso(r.logged_at),
        notes: r.notes,
      })),
      reviews: reviews.rows.map((r) => ({
        id: r.id,
        captainName: r.captain_name,
        rating: r.rating,
        comment: r.comment,
        status: r.status,
        createdAt: iso(r.created_at),
      })),
      complaints: complaints.rows.map((r) => ({
        id: r.id,
        subject: r.subject,
        category: r.category,
        status: r.status,
        priority: r.priority,
        createdAt: iso(r.created_at),
      })),
      bookings: bookings.rows.map((r) => ({
        id: r.id,
        captainName: r.captain_name,
        scheduledAt: iso(r.scheduled_at),
        durationMinutes: r.duration_minutes,
        status: r.status,
      })),
      mealPlans: plans.rows.map((r) => ({ id: r.id, title: r.title, captainName: r.captain_name, createdAt: iso(r.created_at) })),
    });
  })
);

/** PATCH /api/admin/trainees/:id — verify, suspend or restore an account. */
router.patch(
  '/trainees/:id',
  requirePermission('trainees.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المتدرب');
    const { rows } = await query("SELECT * FROM users WHERE id = $1 AND role = 'trainee'", [req.params.id]);
    const user = rows[0];
    if (!user) throw notFound('المتدرب مش موجود');

    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    const name = req.body?.name !== undefined ? text(req.body, 'name', { required: true, max: 120 }) : undefined;
    if (name) set('name', name);
    const verified = bool(req.body?.verified);
    if (verified !== undefined) set('verified', verified);
    const suspended = bool(req.body?.suspended);
    if (suspended !== undefined) {
      set('suspended_at', suspended ? new Date() : null);
      set('suspension_reason', suspended ? text(req.body, 'suspensionReason', { max: 300 }) : '');
    }
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');

    values.push(user.id);
    const updated = await query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`, values);

    if (suspended === true) {
      await notifyUser(user.id, 'تم إيقاف الحساب', text(req.body, 'suspensionReason', { max: 300 }) || 'الحساب اتوقف مؤقتًا. كلم الدعم لو في مشكلة.');
    } else if (suspended === false) {
      await notifyUser(user.id, 'تم تنشيط الحساب', 'أهلاً بيك تاني في سبورتاك.');
    }
    await recordAudit(req, {
      action: 'trainee.update',
      entity: 'trainee',
      entityId: user.id,
      summary: `تعديل بيانات المتدرب ${user.name}`,
      details: req.body,
    });
    res.json({ ok: true, trainee: { id: updated.rows[0].id, name: updated.rows[0].name, suspended: Boolean(updated.rows[0].suspended_at) } });
  })
);

/** POST /api/admin/trainees/:id/notify — send one user a notification. */
router.post(
  '/trainees/:id/notify',
  requirePermission('notifications.send'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف المتدرب');
    const title = text(req.body, 'title', { required: true, max: 160 });
    const body = text(req.body, 'body', { max: 1000 });
    const { rows } = await query("SELECT id, name FROM users WHERE id = $1 AND role = 'trainee'", [req.params.id]);
    if (!rows[0]) throw notFound('المتدرب مش موجود');
    await notifyUser(rows[0].id, title, body);
    await recordAudit(req, { action: 'notification.user', entity: 'trainee', entityId: rows[0].id, summary: `إشعار لـ ${rows[0].name}: ${title}` });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ captains */

/** GET /api/admin/captains */
router.get(
  '/captains',
  requirePermission('captains.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = "WHERE u.role = 'captain'";
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (u.name ILIKE $${values.length} OR u.phone ILIKE $${values.length} OR u.email ILIKE $${values.length})`;
    }
    if (req.query.verification) {
      values.push(req.query.verification);
      where += ` AND cp.verification_status = $${values.length}`;
    }
    if (req.query.sport) {
      values.push(req.query.sport);
      where += ` AND cp.category = $${values.length}`;
    }
    if (req.query.status === 'suspended') where += ' AND u.suspended_at IS NOT NULL';

    const total = await query(
      `SELECT count(*)::int AS n FROM users u JOIN captain_profiles cp ON cp.user_id = u.id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT u.id, u.name, u.phone, u.email, u.city, u.verified, u.suspended_at, u.created_at,
              cp.title, cp.category, cp.rating, cp.reviews_count, cp.trainees_count, cp.verification_status,
              (SELECT count(*)::int FROM captain_certificates c WHERE c.captain_id = u.id AND c.status = 'pending') AS certificates_pending,
              (SELECT count(*)::int FROM subscriptions s WHERE s.captain_id = u.id AND s.status = 'active') AS active_subs,
              (SELECT COALESCE(SUM(p.amount), 0)::numeric FROM payments p WHERE p.captain_id = u.id AND p.status = 'verified') AS earned
         FROM users u JOIN captain_profiles cp ON cp.user_id = u.id ${where}
        ORDER BY u.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      captains: rows.map((r) => ({
        id: r.id,
        name: r.name,
        phone: r.phone,
        email: r.email,
        city: r.city,
        title: r.title,
        category: r.category,
        rating: num(r.rating),
        reviewsCount: r.reviews_count,
        traineesCount: r.trainees_count,
        verification: r.verification_status,
        verified: r.verified,
        suspended: Boolean(r.suspended_at),
        certificatesPending: r.certificates_pending,
        activeSubscriptions: r.active_subs,
        earnedTotal: num(r.earned),
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** GET /api/admin/captains/:id — the captain's full file, for verification review. */
router.get(
  '/captains/:id',
  requirePermission('captains.view'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const { rows } = await query(
      `SELECT u.*, cp.title, cp.bio, cp.category, cp.tags, cp.experience_years, cp.achievements, cp.rating,
              cp.reviews_count, cp.trainees_count, cp.verification_status, cp.verification_note,
              cp.verified_at, cp.cover_url
         FROM users u JOIN captain_profiles cp ON cp.user_id = u.id
        WHERE u.id = $1 AND u.role = 'captain'`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) throw notFound('الكابتن مش موجود');

    const [certs, plans, subs, reviews, bookings, availability, payments] = await Promise.all([
      query('SELECT id, title, status, review_note, file_mime, file_name, created_at, reviewed_at FROM captain_certificates WHERE captain_id = $1 ORDER BY created_at DESC', [row.id]),
      query('SELECT * FROM plans WHERE captain_id = $1 ORDER BY created_at DESC', [row.id]),
      query(
        `SELECT s.*, t.name AS trainee_name, pl.name AS plan_name FROM subscriptions s
           JOIN users t ON t.id = s.trainee_id LEFT JOIN plans pl ON pl.id = s.plan_id
          WHERE s.captain_id = $1 ORDER BY s.created_at DESC LIMIT 50`,
        [row.id]
      ),
      query('SELECT r.*, t.name AS trainee_name FROM reviews r JOIN users t ON t.id = r.trainee_id WHERE r.captain_id = $1 ORDER BY r.created_at DESC LIMIT 30', [row.id]),
      query('SELECT s.*, t.name AS trainee_name FROM sessions s JOIN users t ON t.id = s.trainee_id WHERE s.captain_id = $1 ORDER BY s.scheduled_at DESC LIMIT 30', [row.id]),
      query('SELECT id, weekday, start_time, end_time FROM captain_availability WHERE captain_id = $1 ORDER BY weekday, start_time', [row.id]),
      query("SELECT COALESCE(SUM(amount), 0)::numeric AS total FROM payments WHERE captain_id = $1 AND status = 'verified'", [row.id]),
    ]);

    res.json({
      captain: {
        id: row.id,
        name: row.name,
        phone: row.phone,
        email: row.email,
        city: row.city,
        avatarUrl: row.avatar_url,
        coverUrl: row.cover_url,
        title: row.title,
        bio: row.bio,
        category: row.category,
        tags: row.tags || [],
        experienceYears: row.experience_years,
        achievements: row.achievements,
        rating: num(row.rating),
        reviewsCount: row.reviews_count,
        traineesCount: row.trainees_count,
        verification: row.verification_status,
        verificationNote: row.verification_note,
        verifiedAt: iso(row.verified_at),
        verified: row.verified,
        suspended: Boolean(row.suspended_at),
        suspensionReason: row.suspension_reason,
        createdAt: iso(row.created_at),
        earnedTotal: num(payments.rows[0].total),
      },
      certificates: certs.rows.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        note: r.review_note,
        hasFile: Boolean(r.file_mime),
        fileName: r.file_name,
        mimeType: r.file_mime,
        createdAt: iso(r.created_at),
        reviewedAt: iso(r.reviewed_at),
      })),
      plans: plans.rows.map((r) => ({
        id: r.id,
        name: r.name,
        price: num(r.price),
        period: r.period,
        active: r.active,
        popular: r.popular,
      })),
      subscriptions: subs.rows.map((r) => ({
        id: r.id,
        traineeName: r.trainee_name,
        planName: r.plan_name,
        status: r.status,
        price: num(r.price),
        startDate: iso(r.start_date),
        endDate: iso(r.end_date),
        createdAt: iso(r.created_at),
      })),
      reviews: reviews.rows.map((r) => ({
        id: r.id,
        traineeName: r.trainee_name,
        rating: r.rating,
        comment: r.comment,
        status: r.status,
        createdAt: iso(r.created_at),
      })),
      bookings: bookings.rows.map((r) => ({
        id: r.id,
        traineeName: r.trainee_name,
        scheduledAt: iso(r.scheduled_at),
        durationMinutes: r.duration_minutes,
        status: r.status,
      })),
      availability: availability.rows.map((r) => ({ id: r.id, weekday: r.weekday, startTime: r.start_time, endTime: r.end_time })),
    });
  })
);

/**
 * POST /api/admin/captains/:id/verification — approve or reject a captain.
 * Approval is the only thing that sets users.verified, so a captain can never
 * look verified before a reviewer said so.
 */
router.post(
  '/captains/:id/verification',
  requirePermission('captains.verify'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const decision = String(req.body?.decision || '');
    if (!['approved', 'rejected', 'pending'].includes(decision)) throw badRequest('القرار لازم يكون approved أو rejected');
    const note = text(req.body, 'note', { max: 500 });

    const { rows } = await query(
      `SELECT u.id, u.name, cp.verification_status FROM users u JOIN captain_profiles cp ON cp.user_id = u.id
        WHERE u.id = $1 AND u.role = 'captain'`,
      [req.params.id]
    );
    const captain = rows[0];
    if (!captain) throw notFound('الكابتن مش موجود');
    if (decision === 'rejected' && !note) throw badRequest('لازم تكتب سبب الرفض');

    await transaction(async (client) => {
      await client.query(
        `UPDATE captain_profiles
            SET verification_status = $2,
                verification_note = $3,
                verified_at = CASE WHEN $2 = 'approved' THEN now() ELSE NULL END,
                verified_by = $4
          WHERE user_id = $1`,
        [captain.id, decision, note, req.admin.id]
      );
      await client.query('UPDATE users SET verified = $2 WHERE id = $1', [captain.id, decision === 'approved']);
    });

    const messages = {
      approved: ['تم اعتماد حسابك', 'حسابك كمدرب اتاعتمد وبقى ظاهر للمتدربين في سبورتاك.'],
      rejected: ['مراجعة حسابك', note || 'في حاجة محتاجة تتظبط في حسابك، راجع بياناتك وارفعها تاني.'],
      pending: ['حسابك تحت المراجعة', 'استلمنا حسابك وهو دلوقتي تحت المراجعة.'],
    };
    await notifyUser(captain.id, messages[decision][0], messages[decision][1]);

    await recordAudit(req, {
      action: `captain.verification.${decision}`,
      entity: 'captain',
      entityId: captain.id,
      summary: `مراجعة حساب الكابتن ${captain.name}: ${decision}${note ? ` — ${note}` : ''}`,
    });
    res.json({ ok: true, verification: decision });
  })
);

/** PATCH /api/admin/captains/:id — suspend or restore a captain, or fix a name. */
router.patch(
  '/captains/:id',
  requirePermission('captains.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const { rows } = await query("SELECT * FROM users WHERE id = $1 AND role = 'captain'", [req.params.id]);
    const captain = rows[0];
    if (!captain) throw notFound('الكابتن مش موجود');

    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (req.body?.name !== undefined) set('name', text(req.body, 'name', { required: true, max: 120 }));
    const suspended = bool(req.body?.suspended);
    if (suspended !== undefined) {
      set('suspended_at', suspended ? new Date() : null);
      set('suspension_reason', suspended ? text(req.body, 'suspensionReason', { max: 300 }) : '');
    }
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(captain.id);
    await query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
    await recordAudit(req, { action: 'captain.update', entity: 'captain', entityId: captain.id, summary: `تعديل بيانات الكابتن ${captain.name}`, details: req.body });
    res.json({ ok: true });
  })
);

/** GET /api/admin/captains/:id/availability */
router.get(
  '/captains/:id/availability',
  requirePermission('bookings.view'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const { rows } = await query(
      'SELECT id, weekday, start_time, end_time FROM captain_availability WHERE captain_id = $1 ORDER BY weekday, start_time',
      [req.params.id]
    );
    res.json({ availability: rows.map((r) => ({ id: r.id, weekday: r.weekday, startTime: r.start_time, endTime: r.end_time })) });
  })
);

/** PUT /api/admin/captains/:id/availability — replace the whole week in one go. */
router.put(
  '/captains/:id/availability',
  requirePermission('bookings.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الكابتن');
    const slots = Array.isArray(req.body?.slots) ? req.body.slots : [];
    if (slots.length > 40) throw badRequest('أقصى عدد مواعيد في الأسبوع 40');
    for (const slot of slots) {
      const weekday = Number(slot.weekday);
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw badRequest('يوم غير صالح');
      if (!/^\d{2}:\d{2}/.test(String(slot.startTime)) || !/^\d{2}:\d{2}/.test(String(slot.endTime))) {
        throw badRequest('الوقت لازم يكون بصيغة HH:MM');
      }
      if (String(slot.startTime) >= String(slot.endTime)) throw badRequest('وقت النهاية لازم يكون بعد البداية');
    }
    await transaction(async (client) => {
      await client.query('DELETE FROM captain_availability WHERE captain_id = $1', [req.params.id]);
      for (const slot of slots) {
        await client.query(
          'INSERT INTO captain_availability (captain_id, weekday, start_time, end_time) VALUES ($1, $2, $3, $4)',
          [req.params.id, Number(slot.weekday), slot.startTime, slot.endTime]
        );
      }
    });
    await recordAudit(req, { action: 'captain.availability', entity: 'captain', entityId: req.params.id, summary: `تعديل مواعيد الكابتن (${slots.length} موعد)` });
    res.json({ ok: true, count: slots.length });
  })
);

/* -------------------------------------------------------------- certificates */

/** GET /api/admin/certificates?status=pending */
router.get(
  '/certificates',
  requirePermission('captains.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req, 30);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND c.status = $${values.length}`;
    }
    const total = await query(`SELECT count(*)::int AS n FROM captain_certificates c ${where}`, values);
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT c.id, c.title, c.status, c.review_note, c.file_mime, c.file_name, c.created_at, c.reviewed_at,
              u.id AS captain_id, u.name AS captain_name, u.phone AS captain_phone
         FROM captain_certificates c JOIN users u ON u.id = c.captain_id ${where}
        ORDER BY CASE WHEN c.status = 'pending' THEN 0 ELSE 1 END, c.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      certificates: rows.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        note: r.review_note,
        captainId: r.captain_id,
        captainName: r.captain_name,
        captainPhone: r.captain_phone,
        hasFile: Boolean(r.file_mime),
        fileName: r.file_name,
        mimeType: r.file_mime,
        createdAt: iso(r.created_at),
        reviewedAt: iso(r.reviewed_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** GET /api/admin/certificates/:id/file — the uploaded file, for a reviewer. */
router.get(
  '/certificates/:id/file',
  requirePermission('captains.view'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الشهادة');
    const { rows } = await query('SELECT file_data, file_mime, file_name FROM captain_certificates WHERE id = $1', [req.params.id]);
    const row = rows[0];
    if (!row) throw notFound('الشهادة مش موجودة');
    if (!row.file_data) throw notFound('مفيش ملف مرفوع على الشهادة دي');
    res.setHeader('content-type', row.file_mime || 'application/octet-stream');
    res.setHeader('content-disposition', `inline; filename="${encodeURIComponent(row.file_name || 'certificate')}"`);
    res.setHeader('cache-control', 'private, max-age=60');
    res.send(row.file_data);
  })
);

/** POST /api/admin/certificates/:id/review */
router.post(
  '/certificates/:id/review',
  requirePermission('captains.verify'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الشهادة');
    const decision = String(req.body?.decision || req.body?.status || '');
    if (!['approved', 'rejected'].includes(decision)) throw badRequest('القرار لازم يكون approved أو rejected');
    const note = text(req.body, 'note', { max: 500 });
    if (decision === 'rejected' && !note) throw badRequest('لازم تكتب سبب الرفض');

    const { rows } = await query('SELECT * FROM captain_certificates WHERE id = $1', [req.params.id]);
    const certificate = rows[0];
    if (!certificate) throw notFound('الشهادة مش موجودة');

    await query(
      `UPDATE captain_certificates
          SET status = $2, review_note = $3, admin_reviewed_by = $4, reviewed_at = now()
        WHERE id = $1`,
      [certificate.id, decision, note, req.admin.id]
    );
    await notifyUser(
      certificate.captain_id,
      decision === 'approved' ? 'شهادتك اتقبلت' : 'شهادتك اترفضت',
      note || (decision === 'approved' ? 'الشهادة ظهرت في بروفايلك.' : 'راجع الشهادة وارفعها تاني.')
    );
    await recordAudit(req, {
      action: `certificate.${decision}`,
      entity: 'certificate',
      entityId: certificate.id,
      summary: `مراجعة شهادة «${certificate.title}»: ${decision}${note ? ` — ${note}` : ''}`,
    });
    res.json({ ok: true, status: decision });
  })
);

/* ------------------------------------------------------- sports & specialities */

/** GET /api/admin/catalog */
router.get(
  '/catalog',
  requirePermission('captains.view'),
  asyncHandler(async (_req, res) => {
    const [sports, specs] = await Promise.all([
      query('SELECT * FROM sports ORDER BY sort_order, name_ar'),
      query('SELECT * FROM specialisations ORDER BY sort_order, name_ar'),
    ]);
    res.json({
      sports: sports.rows.map((r) => ({
        id: r.id,
        nameAr: r.name_ar,
        nameEn: r.name_en,
        icon: r.icon,
        active: r.active,
        sortOrder: r.sort_order,
      })),
      specialisations: specs.rows.map((r) => ({
        id: r.id,
        sportId: r.sport_id,
        nameAr: r.name_ar,
        nameEn: r.name_en,
        active: r.active,
        sortOrder: r.sort_order,
      })),
    });
  })
);

/** POST /api/admin/sports */
router.post(
  '/sports',
  requirePermission('catalog.manage'),
  asyncHandler(async (req, res) => {
    const nameAr = text(req.body, 'nameAr', { required: true, max: 80 });
    const nameEn = text(req.body, 'nameEn', { required: true, max: 80 });
    const { rows } = await query(
      `INSERT INTO sports (name_ar, name_en, icon, sort_order, active) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [nameAr, nameEn, text(req.body, 'icon', { max: 8 }), toInt(req.body?.sortOrder, 0, { min: 0, max: 999 }), bool(req.body?.active) ?? true]
    );
    await recordAudit(req, { action: 'sport.create', entity: 'sport', entityId: rows[0].id, summary: `إضافة رياضة ${nameAr}` });
    res.status(201).json({ sport: { id: rows[0].id, nameAr, nameEn } });
  })
);

/** PATCH /api/admin/sports/:id */
router.patch(
  '/sports/:id',
  requirePermission('catalog.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الرياضة');
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (req.body?.nameAr !== undefined) set('name_ar', text(req.body, 'nameAr', { required: true, max: 80 }));
    if (req.body?.nameEn !== undefined) set('name_en', text(req.body, 'nameEn', { required: true, max: 80 }));
    if (req.body?.icon !== undefined) set('icon', text(req.body, 'icon', { max: 8 }));
    if (req.body?.sortOrder !== undefined) set('sort_order', toInt(req.body.sortOrder, 0, { min: 0, max: 999 }));
    if (req.body?.active !== undefined) set('active', bool(req.body.active) ?? true);
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(req.params.id);
    const { rowCount } = await query(`UPDATE sports SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
    if (!rowCount) throw notFound('الرياضة مش موجودة');
    await recordAudit(req, { action: 'sport.update', entity: 'sport', entityId: req.params.id, summary: 'تعديل رياضة', details: req.body });
    res.json({ ok: true });
  })
);

/** DELETE /api/admin/sports/:id */
router.delete(
  '/sports/:id',
  requirePermission('catalog.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الرياضة');
    const { rows } = await query('SELECT name_ar FROM sports WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الرياضة مش موجودة');
    await query('DELETE FROM sports WHERE id = $1', [req.params.id]);
    await recordAudit(req, { action: 'sport.delete', entity: 'sport', entityId: req.params.id, summary: `حذف رياضة ${rows[0].name_ar}` });
    res.json({ ok: true });
  })
);

/** POST /api/admin/specialisations */
router.post(
  '/specialisations',
  requirePermission('catalog.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.body?.sportId, 'معرّف الرياضة');
    const nameAr = text(req.body, 'nameAr', { required: true, max: 80 });
    const nameEn = text(req.body, 'nameEn', { required: true, max: 80 });
    const { rows } = await query(
      `INSERT INTO specialisations (sport_id, name_ar, name_en, sort_order, active) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.body.sportId, nameAr, nameEn, toInt(req.body?.sortOrder, 0, { min: 0, max: 999 }), bool(req.body?.active) ?? true]
    );
    await recordAudit(req, { action: 'specialisation.create', entity: 'specialisation', entityId: rows[0].id, summary: `إضافة تخصص ${nameAr}` });
    res.status(201).json({ specialisation: { id: rows[0].id } });
  })
);

/** PATCH /api/admin/specialisations/:id */
router.patch(
  '/specialisations/:id',
  requirePermission('catalog.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف التخصص');
    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (req.body?.nameAr !== undefined) set('name_ar', text(req.body, 'nameAr', { required: true, max: 80 }));
    if (req.body?.nameEn !== undefined) set('name_en', text(req.body, 'nameEn', { required: true, max: 80 }));
    if (req.body?.sportId !== undefined) set('sport_id', assertUuid(req.body.sportId, 'معرّف الرياضة'));
    if (req.body?.sortOrder !== undefined) set('sort_order', toInt(req.body.sortOrder, 0, { min: 0, max: 999 }));
    if (req.body?.active !== undefined) set('active', bool(req.body.active) ?? true);
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(req.params.id);
    const { rowCount } = await query(`UPDATE specialisations SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
    if (!rowCount) throw notFound('التخصص مش موجود');
    await recordAudit(req, { action: 'specialisation.update', entity: 'specialisation', entityId: req.params.id, summary: 'تعديل تخصص', details: req.body });
    res.json({ ok: true });
  })
);

/** DELETE /api/admin/specialisations/:id */
router.delete(
  '/specialisations/:id',
  requirePermission('catalog.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف التخصص');
    const { rows } = await query('SELECT name_ar FROM specialisations WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('التخصص مش موجود');
    await query('DELETE FROM specialisations WHERE id = $1', [req.params.id]);
    await recordAudit(req, { action: 'specialisation.delete', entity: 'specialisation', entityId: req.params.id, summary: `حذف تخصص ${rows[0].name_ar}` });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ packages */

/** GET /api/admin/plans */
router.get(
  '/plans',
  requirePermission('plans.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (p.name ILIKE $${values.length} OR u.name ILIKE $${values.length})`;
    }
    if (req.query.captainId) {
      values.push(req.query.captainId);
      where += ` AND p.captain_id = $${values.length}`;
    }
    if (req.query.active === 'true') where += ' AND p.active = true';
    if (req.query.active === 'false') where += ' AND p.active = false';

    const total = await query(
      `SELECT count(*)::int AS n FROM plans p JOIN users u ON u.id = p.captain_id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT p.*, u.name AS captain_name,
              (SELECT count(*)::int FROM subscriptions s WHERE s.plan_id = p.id) AS subscriptions
         FROM plans p JOIN users u ON u.id = p.captain_id ${where}
        ORDER BY p.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      plans: rows.map((r) => ({
        id: r.id,
        captainId: r.captain_id,
        captainName: r.captain_name,
        name: r.name,
        description: r.description,
        price: num(r.price),
        period: r.period,
        popular: r.popular,
        discount: r.discount,
        features: r.features || [],
        active: r.active,
        subscriptions: r.subscriptions,
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** PATCH /api/admin/plans/:id — the dashboard edits a package, never creates one for a captain. */
router.patch(
  '/plans/:id',
  requirePermission('plans.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الباقة');
    const { rows } = await query('SELECT * FROM plans WHERE id = $1', [req.params.id]);
    const plan = rows[0];
    if (!plan) throw notFound('الباقة مش موجودة');

    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (req.body?.name !== undefined) set('name', text(req.body, 'name', { required: true, max: 120 }));
    if (req.body?.description !== undefined) set('description', text(req.body, 'description', { max: 1000 }));
    if (req.body?.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0 || price > 1_000_000) throw badRequest('السعر غير صالح');
      set('price', price);
    }
    if (req.body?.period !== undefined) set('period', text(req.body, 'period', { max: 60 }));
    if (req.body?.popular !== undefined) set('popular', bool(req.body.popular) ?? false);
    if (req.body?.active !== undefined) set('active', bool(req.body.active) ?? false);
    if (req.body?.features !== undefined) {
      const features = Array.isArray(req.body.features) ? req.body.features.slice(0, 20).map((f) => String(f).slice(0, 160)) : [];
      set('features', features);
    }
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(plan.id);
    await query(`UPDATE plans SET ${updates.join(', ')} WHERE id = $${values.length}`, values);

    if (req.body?.active === false) {
      await notifyUser(plan.captain_id, 'باقة اتوقفت', `باقة «${plan.name}» اتوقفت مؤقتًا من الإدارة.`);
    }
    await recordAudit(req, { action: 'plan.update', entity: 'plan', entityId: plan.id, summary: `تعديل باقة ${plan.name}`, details: req.body });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------- subscriptions */

/** GET /api/admin/subscriptions */
router.get(
  '/subscriptions',
  requirePermission('subscriptions.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND s.status = $${values.length}`;
    }
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (t.name ILIKE $${values.length} OR c.name ILIKE $${values.length} OR p.name ILIKE $${values.length})`;
    }
    if (req.query.captainId) {
      values.push(req.query.captainId);
      where += ` AND s.captain_id = $${values.length}`;
    }
    const total = await query(
      `SELECT count(*)::int AS n FROM subscriptions s
         JOIN users t ON t.id = s.trainee_id JOIN users c ON c.id = s.captain_id LEFT JOIN plans p ON p.id = s.plan_id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT s.*, t.name AS trainee_name, c.name AS captain_name, p.name AS plan_name,
              (SELECT status FROM payments pay WHERE pay.subscription_id = s.id ORDER BY created_at DESC LIMIT 1) AS payment_status
         FROM subscriptions s
         JOIN users t ON t.id = s.trainee_id JOIN users c ON c.id = s.captain_id LEFT JOIN plans p ON p.id = s.plan_id
         ${where}
        ORDER BY s.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      subscriptions: rows.map((r) => ({
        id: r.id,
        traineeId: r.trainee_id,
        traineeName: r.trainee_name,
        captainId: r.captain_id,
        captainName: r.captain_name,
        planName: r.plan_name,
        status: r.status,
        paymentStatus: r.payment_status,
        price: num(r.price),
        period: r.period,
        paymentMethod: r.payment_method,
        startDate: iso(r.start_date),
        endDate: iso(r.end_date),
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** POST /api/admin/subscriptions/:id/status */
router.post(
  '/subscriptions/:id/status',
  requirePermission('subscriptions.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الاشتراك');
    const status = String(req.body?.status || '');
    if (!['active', 'cancelled', 'expired', 'rejected', 'pending'].includes(status)) throw badRequest('حالة غير صالحة');
    const reason = text(req.body, 'reason', { max: 400 });

    const { rows } = await query(
      `SELECT s.*, p.name AS plan_name, p.period AS plan_period FROM subscriptions s LEFT JOIN plans p ON p.id = s.plan_id WHERE s.id = $1`,
      [req.params.id]
    );
    const sub = rows[0];
    if (!sub) throw notFound('الاشتراك مش موجود');

    const start = sub.start_date ? new Date(sub.start_date) : new Date();
    const end = new Date(start.getTime() + periodDays(sub.period || sub.plan_period) * 86_400_000);
    await query(
      `UPDATE subscriptions
          SET status = $2,
              start_date = CASE WHEN $2 = 'active' AND start_date IS NULL THEN $3 ELSE start_date END,
              end_date = CASE WHEN $2 = 'active' THEN $4 ELSE end_date END,
              note = CASE WHEN $5 <> '' THEN $5 ELSE note END
        WHERE id = $1`,
      [sub.id, status, start, status === 'active' ? end : null, reason]
    );

    const labels = {
      active: ['اشتراكك اتفعّل', 'الاشتراك بقى نشط وجاهز.'],
      cancelled: ['اشتراكك اتلغى', reason || 'الاشتراك اتلغى من الإدارة.'],
      expired: ['اشتراكك خلص', reason || 'مدة الاشتراك خلصت.'],
      rejected: ['طلب الاشتراك اترفض', reason || 'طلب الاشتراك اترفض.'],
      pending: ['اشتراكك تحت المراجعة', 'بنراجع الاشتراك دلوقتي.'],
    };
    await notifyUser(sub.trainee_id, labels[status][0], labels[status][1], 'subscription');
    await notifyUser(sub.captain_id, labels[status][0], labels[status][1], 'subscription');
    await recordAudit(req, {
      action: `subscription.${status}`,
      entity: 'subscription',
      entityId: sub.id,
      summary: `تغيير حالة اشتراك إلى ${status}${reason ? ` — ${reason}` : ''}`,
    });
    res.json({ ok: true, status });
  })
);

/* ------------------------------------------------------------------ payments */

/** GET /api/admin/payments */
router.get(
  '/payments',
  requirePermission('payments.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND pay.status = $${values.length}`;
    }
    if (req.query.method && req.query.method !== 'all') {
      values.push(req.query.method);
      where += ` AND pay.method = $${values.length}`;
    }
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (t.name ILIKE $${values.length} OR c.name ILIKE $${values.length} OR pay.account_number ILIKE $${values.length})`;
    }
    const total = await query(
      `SELECT count(*)::int AS n FROM payments pay JOIN users t ON t.id = pay.trainee_id JOIN users c ON c.id = pay.captain_id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT pay.*, t.name AS trainee_name, c.name AS captain_name, s.status AS subscription_status, p.name AS plan_name
         FROM payments pay
         JOIN users t ON t.id = pay.trainee_id
         JOIN users c ON c.id = pay.captain_id
         JOIN subscriptions s ON s.id = pay.subscription_id
         LEFT JOIN plans p ON p.id = s.plan_id
         ${where}
        ORDER BY CASE WHEN pay.status IN ('pending', 'under_review') THEN 0 ELSE 1 END, pay.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      payments: rows.map((r) => ({
        id: r.id,
        subscriptionId: r.subscription_id,
        traineeName: r.trainee_name,
        captainName: r.captain_name,
        planName: r.plan_name,
        amount: num(r.amount),
        method: r.method,
        accountNumber: r.account_number,
        receiptUrl: r.receipt_url,
        status: r.status,
        subscriptionStatus: r.subscription_status,
        reviewNote: r.review_note,
        verifiedAt: iso(r.verified_at),
        createdAt: iso(r.created_at),
      })),
      ...metaOrCount(total.rows[0].n, { limit, page }),
    });
  })
);

/** Small alias so the payments list reads like the rest. */
function metaOrCount(total, pageInfo) {
  return pageMeta(total, pageInfo);
}

/** GET /api/admin/payments/:id — one payment with its receipt and subscription. */
router.get(
  '/payments/:id',
  requirePermission('payments.view'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الدفعة');
    const { rows } = await query(
      `SELECT pay.*, t.name AS trainee_name, t.phone AS trainee_phone, c.name AS captain_name,
              s.status AS subscription_status, s.start_date, s.end_date, p.name AS plan_name
         FROM payments pay
         JOIN users t ON t.id = pay.trainee_id
         JOIN users c ON c.id = pay.captain_id
         JOIN subscriptions s ON s.id = pay.subscription_id
         LEFT JOIN plans p ON p.id = s.plan_id
        WHERE pay.id = $1`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) throw notFound('الدفعة مش موجودة');
    res.json({
      payment: {
        id: row.id,
        subscriptionId: row.subscription_id,
        traineeName: row.trainee_name,
        traineePhone: row.trainee_phone,
        captainName: row.captain_name,
        planName: row.plan_name,
        amount: num(row.amount),
        method: row.method,
        accountNumber: row.account_number,
        receiptUrl: row.receipt_url,
        status: row.status,
        subscriptionStatus: row.subscription_status,
        reviewNote: row.review_note,
        verifiedAt: iso(row.verified_at),
        createdAt: iso(row.created_at),
      },
    });
  })
);

/**
 * POST /api/admin/payments/:id/review
 * Confirming a transfer is what activates the subscription: the dashboard never
 * treats a screenshot alone as proof, a staff member confirms it.
 */
router.post(
  '/payments/:id/review',
  requirePermission('payments.review'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الدفعة');
    const decision = String(req.body?.decision || '');
    if (!['confirm', 'reject', 'under_review'].includes(decision)) throw badRequest('القرار لازم يكون confirm أو reject أو under_review');
    const note = text(req.body, 'note', { max: 500 });
    if (decision === 'reject' && !note) throw badRequest('لازم تكتب سبب الرفض');

    const { rows } = await query(
      `SELECT pay.*, s.period, s.start_date, p.period AS plan_period FROM payments pay
         JOIN subscriptions s ON s.id = pay.subscription_id
         LEFT JOIN plans p ON p.id = s.plan_id
        WHERE pay.id = $1`,
      [req.params.id]
    );
    const payment = rows[0];
    if (!payment) throw notFound('الدفعة مش موجودة');

    if (decision === 'confirm') {
      const start = new Date();
      const end = new Date(start.getTime() + periodDays(payment.period || payment.plan_period) * 86_400_000);
      await transaction(async (client) => {
        await client.query(
          `UPDATE payments SET status = 'verified', verified_at = now(), reviewed_by = $2, review_note = $3, updated_at = now() WHERE id = $1`,
          [payment.id, req.admin.id, note]
        );
        await client.query(
          `UPDATE subscriptions SET status = 'active', start_date = $2, end_date = $3 WHERE id = $1`,
          [payment.subscription_id, start, end]
        );
      });
      await notifyUser(payment.trainee_id, 'تم تأكيد الدفع', 'الدفعة اتأكدت واشتراكك بقى نشط.', 'subscription');
      await notifyUser(payment.captain_id, 'دفعة اتأكدت', `دفعة بقيمة ${Number(payment.amount)} ج.م اتأكدت لمتدربك.`, 'subscription');
    } else if (decision === 'reject') {
      await transaction(async (client) => {
        await client.query(
          `UPDATE payments SET status = 'rejected', reviewed_by = $2, review_note = $3, updated_at = now() WHERE id = $1`,
          [payment.id, req.admin.id, note]
        );
        await client.query("UPDATE subscriptions SET status = 'rejected' WHERE id = $1", [payment.subscription_id]);
      });
      await notifyUser(payment.trainee_id, 'الدفع اترفض', note, 'subscription');
      await notifyUser(payment.captain_id, 'الدفع اترفض', note, 'subscription');
    } else {
      await query(`UPDATE payments SET status = 'under_review', reviewed_by = $2, review_note = $3, updated_at = now() WHERE id = $1`, [
        payment.id,
        req.admin.id,
        note,
      ]);
      await notifyUser(payment.trainee_id, 'دفعتك تحت المراجعة', 'بنراجع إثبات التحويل، هيتأكد قريب.', 'subscription');
    }

    await recordAudit(req, {
      action: `payment.${decision}`,
      entity: 'payment',
      entityId: payment.id,
      summary: `مراجعة دفعة ${Number(payment.amount)} ج.م: ${decision}${note ? ` — ${note}` : ''}`,
    });
    res.json({ ok: true, status: decision === 'confirm' ? 'verified' : decision });
  })
);

/* ------------------------------------------------------------------ bookings */

/** GET /api/admin/bookings */
router.get(
  '/bookings',
  requirePermission('bookings.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND s.status = $${values.length}`;
    }
    if (req.query.captainId) {
      values.push(req.query.captainId);
      where += ` AND s.captain_id = $${values.length}`;
    }
    if (req.query.traineeId) {
      values.push(req.query.traineeId);
      where += ` AND s.trainee_id = $${values.length}`;
    }
    if (req.query.from) {
      values.push(req.query.from);
      where += ` AND s.scheduled_at >= $${values.length}`;
    }
    if (req.query.to) {
      values.push(req.query.to);
      where += ` AND s.scheduled_at <= $${values.length}`;
    }
    const total = await query(
      `SELECT count(*)::int AS n FROM sessions s JOIN users c ON c.id = s.captain_id JOIN users t ON t.id = s.trainee_id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT s.*, c.name AS captain_name, t.name AS trainee_name
         FROM sessions s JOIN users c ON c.id = s.captain_id JOIN users t ON t.id = s.trainee_id
         ${where} ORDER BY s.scheduled_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      bookings: rows.map((r) => ({
        id: r.id,
        captainId: r.captain_id,
        captainName: r.captain_name,
        traineeId: r.trainee_id,
        traineeName: r.trainee_name,
        title: r.title,
        scheduledAt: iso(r.scheduled_at),
        durationMinutes: r.duration_minutes,
        status: r.status,
        notes: r.notes,
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** Throws when the captain already has a session overlapping this window. */
async function assertNoOverlap(client, { captainId, scheduledAt, durationMinutes, excludeId }) {
  const { rows } = await client.query(
    `SELECT id FROM sessions
      WHERE captain_id = $1
        AND status <> 'cancelled'
        AND ($4::uuid IS NULL OR id <> $4)
        AND tstzrange(scheduled_at, scheduled_at + make_interval(mins => duration_minutes))
            && tstzrange($2::timestamptz, $2::timestamptz + make_interval(mins => $3::int))
      LIMIT 1`,
    [captainId, scheduledAt, durationMinutes, excludeId || null]
  );
  if (rows[0]) throw conflict('عند الكابتن حجز تاني في نفس الوقت');
}

/** POST /api/admin/bookings — a staff member books a session for both sides. */
router.post(
  '/bookings',
  requirePermission('bookings.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.body?.captainId, 'معرّف الكابتن');
    assertUuid(req.body?.traineeId, 'معرّف المتدرب');
    const scheduledAt = new Date(String(req.body?.scheduledAt || ''));
    if (Number.isNaN(scheduledAt.getTime())) throw badRequest('التاريخ غير صالح');
    const durationMinutes = toInt(req.body?.durationMinutes, 60, { min: 10, max: 480 });
    const title = text(req.body, 'title', { max: 120 }) || 'جلسة تدريب';
    const notes = text(req.body, 'notes', { max: 1000 });

    const { rows } = await query(
      `INSERT INTO sessions (captain_id, trainee_id, title, scheduled_at, duration_minutes, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.body.captainId, req.body.traineeId, title, scheduledAt, durationMinutes, notes]
    ).catch((err) => {
      if (err.code === '23P01' || err.code === '23505') throw conflict('عند الكابتن حجز تاني في نفس الوقت');
      throw err;
    });

    await notifyUser(req.body.traineeId, 'حجز جديد', `اتحجزت لك جلسة يوم ${scheduledAt.toLocaleDateString('ar-EG')}.`, 'session');
    await notifyUser(req.body.captainId, 'حجز جديد', `اتحجزت جلسة جديدة يوم ${scheduledAt.toLocaleDateString('ar-EG')}.`, 'session');
    await recordAudit(req, { action: 'booking.create', entity: 'booking', entityId: rows[0].id, summary: `حجز جلسة ${title}` });
    res.status(201).json({ booking: { id: rows[0].id } });
  })
);

/** PATCH /api/admin/bookings/:id */
router.patch(
  '/bookings/:id',
  requirePermission('bookings.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الحجز');
    const { rows } = await query('SELECT * FROM sessions WHERE id = $1', [req.params.id]);
    const session = rows[0];
    if (!session) throw notFound('الحجز مش موجود');

    const status = req.body?.status !== undefined ? String(req.body.status) : undefined;
    if (status && !['pending', 'confirmed', 'scheduled', 'completed', 'cancelled', 'no_show'].includes(status)) throw badRequest('حالة الحجز غير صالحة');
    const scheduledAt = req.body?.scheduledAt !== undefined ? new Date(String(req.body.scheduledAt)) : undefined;
    if (scheduledAt && Number.isNaN(scheduledAt.getTime())) throw badRequest('التاريخ غير صالح');
    const durationMinutes = req.body?.durationMinutes !== undefined ? toInt(req.body.durationMinutes, session.duration_minutes, { min: 10, max: 480 }) : undefined;
    const notes = req.body?.notes !== undefined ? text(req.body, 'notes', { max: 1000 }) : undefined;

    if (status !== 'cancelled') {
      await assertNoOverlap({ query }, {
        captainId: session.captain_id,
        scheduledAt: scheduledAt || session.scheduled_at,
        durationMinutes: durationMinutes || session.duration_minutes,
        excludeId: session.id,
      });
    }

    await query(
      `UPDATE sessions
          SET status = COALESCE($2, status),
              scheduled_at = COALESCE($3, scheduled_at),
              duration_minutes = COALESCE($4, duration_minutes),
              notes = COALESCE($5, notes)
        WHERE id = $1`,
      [session.id, status || null, scheduledAt || null, durationMinutes || null, notes === undefined ? null : notes]
    );
    if (status) {
      const label = { pending: 'طلب حجز جديد', confirmed: 'الحجز اتأكد', scheduled: 'تم تعديل الحجز', completed: 'الجلسة اتعملت', cancelled: 'الجلسة اتلغت', no_show: 'الجلسة اتسجلت غياب' }[status];
      await notifyUser(session.trainee_id, label, `جلسة «${session.title}»`, 'session');
      await notifyUser(session.captain_id, label, `جلسة «${session.title}»`, 'session');
    }
    await recordAudit(req, { action: 'booking.update', entity: 'booking', entityId: session.id, summary: `تعديل حجز${status ? ` إلى ${status}` : ''}`, details: req.body });
    res.json({ ok: true });
  })
);

/* --------------------------------------------------------------- meal plans */

function mealPayload(meal) {
  return {
    dayName: String(meal?.dayName || '').slice(0, 40),
    mealType: String(meal?.mealType || '').slice(0, 40),
    title: String(meal?.title || '').slice(0, 160),
    calories: toInt(meal?.calories, 0, { min: 0, max: 20000 }),
    protein: toInt(meal?.protein, 0, { min: 0, max: 2000 }),
    carbs: toInt(meal?.carbs, 0, { min: 0, max: 2000 }),
    fats: toInt(meal?.fats, 0, { min: 0, max: 2000 }),
    items: Array.isArray(meal?.items) ? meal.items.slice(0, 40).map((i) => String(i).slice(0, 160)) : [],
  };
}

/** GET /api/admin/meal-plans */
router.get(
  '/meal-plans',
  requirePermission('mealplans.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.traineeId) {
      values.push(req.query.traineeId);
      where += ` AND mp.trainee_id = $${values.length}`;
    }
    if (req.query.captainId) {
      values.push(req.query.captainId);
      where += ` AND mp.captain_id = $${values.length}`;
    }
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (mp.title ILIKE $${values.length} OR t.name ILIKE $${values.length})`;
    }
    const total = await query(
      `SELECT count(*)::int AS n FROM meal_plans mp JOIN users t ON t.id = mp.trainee_id JOIN users c ON c.id = mp.captain_id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT mp.*, t.name AS trainee_name, c.name AS captain_name,
              (SELECT count(*)::int FROM meals m WHERE m.meal_plan_id = mp.id) AS meals
         FROM meal_plans mp JOIN users t ON t.id = mp.trainee_id JOIN users c ON c.id = mp.captain_id
         ${where} ORDER BY mp.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      mealPlans: rows.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        traineeId: r.trainee_id,
        traineeName: r.trainee_name,
        captainId: r.captain_id,
        captainName: r.captain_name,
        meals: r.meals,
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** GET /api/admin/meal-plans/:id */
router.get(
  '/meal-plans/:id',
  requirePermission('mealplans.view'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    const { rows } = await query(
      `SELECT mp.*, t.name AS trainee_name, c.name AS captain_name
         FROM meal_plans mp JOIN users t ON t.id = mp.trainee_id JOIN users c ON c.id = mp.captain_id
        WHERE mp.id = $1`,
      [req.params.id]
    );
    const plan = rows[0];
    if (!plan) throw notFound('البرنامج مش موجود');
    const meals = await query('SELECT * FROM meals WHERE meal_plan_id = $1 ORDER BY day_name, meal_type', [plan.id]);
    res.json({
      mealPlan: {
        id: plan.id,
        title: plan.title,
        description: plan.description,
        traineeId: plan.trainee_id,
        traineeName: plan.trainee_name,
        captainId: plan.captain_id,
        captainName: plan.captain_name,
        createdAt: iso(plan.created_at),
      },
      meals: meals.rows.map((m) => ({
        id: m.id,
        dayName: m.day_name,
        mealType: m.meal_type,
        title: m.title,
        calories: m.calories,
        protein: m.protein,
        carbs: m.carbs,
        fats: m.fats,
        items: m.items || [],
      })),
    });
  })
);

/** POST /api/admin/meal-plans */
router.post(
  '/meal-plans',
  requirePermission('mealplans.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.body?.captainId, 'معرّف الكابتن');
    assertUuid(req.body?.traineeId, 'معرّف المتدرب');
    const title = text(req.body, 'title', { required: true, max: 160 });
    const description = text(req.body, 'description', { max: 2000 });
    const meals = Array.isArray(req.body?.meals) ? req.body.meals.slice(0, 60).map(mealPayload) : [];

    const plan = await transaction(async (client) => {
      const { rows } = await client.query(
        'INSERT INTO meal_plans (captain_id, trainee_id, title, description) VALUES ($1, $2, $3, $4) RETURNING *',
        [req.body.captainId, req.body.traineeId, title, description]
      );
      for (const meal of meals) {
        await client.query(
          `INSERT INTO meals (meal_plan_id, day_name, meal_type, title, calories, protein, carbs, fats, items)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [rows[0].id, meal.dayName, meal.mealType, meal.title, meal.calories, meal.protein, meal.carbs, meal.fats, meal.items]
        );
      }
      return rows[0];
    });

    await notifyUser(req.body.traineeId, 'برنامج غذائي جديد', `الكابتن بعتلك برنامج «${title}».`, 'info');
    await recordAudit(req, { action: 'mealplan.create', entity: 'mealplan', entityId: plan.id, summary: `إنشاء برنامج غذائي ${title}` });
    res.status(201).json({ mealPlan: { id: plan.id } });
  })
);

/** PATCH /api/admin/meal-plans/:id — replaces the meal list when one is sent. */
router.patch(
  '/meal-plans/:id',
  requirePermission('mealplans.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    const { rows } = await query('SELECT * FROM meal_plans WHERE id = $1', [req.params.id]);
    const plan = rows[0];
    if (!plan) throw notFound('البرنامج مش موجود');

    const title = req.body?.title !== undefined ? text(req.body, 'title', { required: true, max: 160 }) : plan.title;
    const description = req.body?.description !== undefined ? text(req.body, 'description', { max: 2000 }) : plan.description;
    const meals = Array.isArray(req.body?.meals) ? req.body.meals.slice(0, 60).map(mealPayload) : null;

    await transaction(async (client) => {
      await client.query('UPDATE meal_plans SET title = $2, description = $3, updated_at = now() WHERE id = $1', [plan.id, title, description]);
      if (meals) {
        await client.query('DELETE FROM meals WHERE meal_plan_id = $1', [plan.id]);
        for (const meal of meals) {
          await client.query(
            `INSERT INTO meals (meal_plan_id, day_name, meal_type, title, calories, protein, carbs, fats, items)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [plan.id, meal.dayName, meal.mealType, meal.title, meal.calories, meal.protein, meal.carbs, meal.fats, meal.items]
          );
        }
      }
    });

    await notifyUser(plan.trainee_id, 'تحديث برنامجك الغذائي', `برنامج «${title}» اتحدث.`, 'info');
    await recordAudit(req, { action: 'mealplan.update', entity: 'mealplan', entityId: plan.id, summary: `تعديل برنامج غذائي ${title}` });
    res.json({ ok: true });
  })
);

/** DELETE /api/admin/meal-plans/:id */
router.delete(
  '/meal-plans/:id',
  requirePermission('mealplans.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البرنامج');
    const { rows } = await query('SELECT * FROM meal_plans WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('البرنامج مش موجود');
    await query('DELETE FROM meal_plans WHERE id = $1', [req.params.id]);
    await recordAudit(req, { action: 'mealplan.delete', entity: 'mealplan', entityId: req.params.id, summary: `حذف برنامج ${rows[0].title}` });
    res.json({ ok: true });
  })
);

/* ---------------------------------------------------------------- complaints */

/** GET /api/admin/complaints — support tickets raised from the apps. */
router.get(
  '/complaints',
  requirePermission('complaints.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND r.status = $${values.length}`;
    }
    if (req.query.priority && req.query.priority !== 'all') {
      values.push(req.query.priority);
      where += ` AND r.priority = $${values.length}`;
    }
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (r.subject ILIKE $${values.length} OR u.name ILIKE $${values.length} OR r.description ILIKE $${values.length})`;
    }
    const total = await query(`SELECT count(*)::int AS n FROM issue_reports r JOIN users u ON u.id = r.user_id ${where}`, values);
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT r.*, u.name AS user_name, u.phone AS user_phone, u.role AS user_role
         FROM issue_reports r JOIN users u ON u.id = r.user_id ${where}
        ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,
                 CASE r.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,
                 r.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      complaints: rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        userPhone: r.user_phone,
        userRole: r.user_role,
        category: r.category,
        subject: r.subject,
        description: r.description,
        images: r.images || [],
        status: r.status,
        priority: r.priority,
        adminReply: r.admin_reply,
        resolution: r.resolution,
        createdAt: iso(r.created_at),
        handledAt: iso(r.handled_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** PATCH /api/admin/complaints/:id */
router.patch(
  '/complaints/:id',
  requirePermission('complaints.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الشكوى');
    const { rows } = await query('SELECT * FROM issue_reports WHERE id = $1', [req.params.id]);
    const ticket = rows[0];
    if (!ticket) throw notFound('الشكوى مش موجودة');

    const status = req.body?.status !== undefined ? String(req.body.status) : undefined;
    if (status && !['open', 'in_progress', 'closed', 'rejected'].includes(status)) throw badRequest('حالة غير صالحة');
    const priority = req.body?.priority !== undefined ? String(req.body.priority) : undefined;
    if (priority && !['low', 'normal', 'high', 'urgent'].includes(priority)) throw badRequest('أولوية غير صالحة');
    const reply = req.body?.adminReply !== undefined ? text(req.body, 'adminReply', { max: 2000 }) : undefined;
    const resolution = req.body?.resolution !== undefined ? text(req.body, 'resolution', { max: 2000 }) : undefined;

    await query(
      `UPDATE issue_reports
          SET status = COALESCE($2, status),
              priority = COALESCE($3, priority),
              admin_reply = COALESCE($4, admin_reply),
              resolution = COALESCE($5, resolution),
              handled_by = $6,
              handled_at = CASE WHEN $2 IN ('closed', 'rejected') THEN now() ELSE handled_at END,
              updated_at = now()
        WHERE id = $1`,
      [ticket.id, status || null, priority || null, reply === undefined ? null : reply, resolution === undefined ? null : resolution, req.admin.id]
    );

    if (reply) {
      await notifyUser(ticket.user_id, 'رد على شكوتك', reply, 'info');
    }
    await recordAudit(req, {
      action: 'complaint.update',
      entity: 'complaint',
      entityId: ticket.id,
      summary: `تحديث شكوى «${ticket.subject}»${status ? ` إلى ${status}` : ''}`,
    });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------ content reports */

/** GET /api/admin/reports */
router.get(
  '/reports',
  requirePermission('reports.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND r.status = $${values.length}`;
    }
    if (req.query.targetType && req.query.targetType !== 'all') {
      values.push(req.query.targetType);
      where += ` AND r.target_type = $${values.length}`;
    }
    const total = await query(`SELECT count(*)::int AS n FROM content_reports r ${where}`, values);
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT r.*, u.name AS reporter_name
         FROM content_reports r LEFT JOIN users u ON u.id = r.reporter_id ${where}
        ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'in_review' THEN 1 ELSE 2 END, r.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      reports: rows.map((r) => ({
        id: r.id,
        reporterName: r.reporter_name,
        targetType: r.target_type,
        targetId: r.target_id,
        reason: r.reason,
        details: r.details,
        status: r.status,
        resolution: r.resolution,
        createdAt: iso(r.created_at),
        handledAt: iso(r.handled_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** PATCH /api/admin/reports/:id — resolve or dismiss, optionally hiding the target. */
router.patch(
  '/reports/:id',
  requirePermission('reports.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف البلاغ');
    const status = String(req.body?.status || '');
    if (!['open', 'in_review', 'resolved', 'dismissed'].includes(status)) throw badRequest('حالة غير صالحة');
    const resolution = text(req.body, 'resolution', { max: 2000 });
    const hideTarget = bool(req.body?.hideTarget) === true;

    const { rows } = await query('SELECT * FROM content_reports WHERE id = $1', [req.params.id]);
    const report = rows[0];
    if (!report) throw notFound('البلاغ مش موجود');

    await transaction(async (client) => {
      await client.query(
        `UPDATE content_reports SET status = $2, resolution = $3, handled_by = $4, handled_at = now() WHERE id = $1`,
        [report.id, status, resolution, req.admin.id]
      );
      if (hideTarget && report.target_type === 'review' && report.target_id) {
        await client.query(
          `UPDATE reviews SET status = 'hidden', hidden_reason = $2, moderated_by = $3, moderated_at = now() WHERE id = $1`,
          [report.target_id, resolution || 'بلاغ مرفوض', req.admin.id]
        );
      }
    });

    await recordAudit(req, {
      action: `report.${status}`,
      entity: 'report',
      entityId: report.id,
      summary: `بلاغ ${report.target_type}: ${status}${hideTarget ? ' (المحتوى اتخفى)' : ''}`,
    });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------- reviews */

/** GET /api/admin/reviews */
router.get(
  '/reviews',
  requirePermission('reviews.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req);
    const values = [];
    let where = 'WHERE true';
    if (req.query.status && req.query.status !== 'all') {
      values.push(req.query.status);
      where += ` AND r.status = $${values.length}`;
    }
    if (req.query.captainId) {
      values.push(req.query.captainId);
      where += ` AND r.captain_id = $${values.length}`;
    }
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (r.comment ILIKE $${values.length} OR t.name ILIKE $${values.length} OR c.name ILIKE $${values.length})`;
    }
    const total = await query(
      `SELECT count(*)::int AS n FROM reviews r JOIN users t ON t.id = r.trainee_id JOIN users c ON c.id = r.captain_id ${where}`,
      values
    );
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT r.*, t.name AS trainee_name, c.name AS captain_name
         FROM reviews r JOIN users t ON t.id = r.trainee_id JOIN users c ON c.id = r.captain_id
         ${where} ORDER BY r.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      reviews: rows.map((r) => ({
        id: r.id,
        captainId: r.captain_id,
        captainName: r.captain_name,
        traineeName: r.trainee_name,
        rating: r.rating,
        comment: r.comment,
        status: r.status,
        hiddenReason: r.hidden_reason,
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** POST /api/admin/reviews/:id/moderate */
router.post(
  '/reviews/:id/moderate',
  requirePermission('reviews.moderate'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف التقييم');
    const action = String(req.body?.action || '');
    if (!['hide', 'publish'].includes(action)) throw badRequest('الإجراء لازم يكون hide أو publish');
    const reason = text(req.body, 'reason', { max: 500 });
    if (action === 'hide' && !reason) throw badRequest('لازم تكتب سبب الإخفاء');

    const { rows } = await query('SELECT * FROM reviews WHERE id = $1', [req.params.id]);
    const review = rows[0];
    if (!review) throw notFound('التقييم مش موجود');

    await query(
      `UPDATE reviews SET status = $2, hidden_reason = $3, moderated_by = $4, moderated_at = now() WHERE id = $1`,
      [review.id, action === 'hide' ? 'hidden' : 'published', action === 'hide' ? reason : '', req.admin.id]
    );
    await notifyUser(
      review.trainee_id,
      action === 'hide' ? 'تقييمك اتخفى' : 'تقييمك رجع ظاهر',
      action === 'hide' ? reason : 'تقييمك بقى ظاهر تاني على بروفايل المدرب.',
      'review'
    );
    await recordAudit(req, {
      action: `review.${action}`,
      entity: 'review',
      entityId: review.id,
      summary: `تقييم ${review.rating}★: ${action === 'hide' ? `اتخفى — ${reason}` : 'رجع ظاهر'}`,
    });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------- notifications */

/** GET /api/admin/notifications — the most recent in-app notifications sent. */
router.get(
  '/notifications',
  requirePermission('notifications.send'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req, 30);
    const values = [];
    let where = 'WHERE true';
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (n.title ILIKE $${values.length} OR n.body ILIKE $${values.length} OR u.name ILIKE $${values.length})`;
    }
    const total = await query(`SELECT count(*)::int AS n FROM notifications n JOIN users u ON u.id = n.user_id ${where}`, values);
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT n.*, u.name AS user_name, u.role AS user_role FROM notifications n JOIN users u ON u.id = n.user_id
        ${where} ORDER BY n.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      notifications: rows.map((r) => ({
        id: r.id,
        userName: r.user_name,
        userRole: r.user_role,
        title: r.title,
        body: r.body,
        type: r.type,
        read: Boolean(r.read_at),
        createdAt: iso(r.created_at),
      })),
      push: { configured: push.isConfigured() },
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

/** POST /api/admin/notifications/broadcast */
router.post(
  '/notifications/broadcast',
  requirePermission('notifications.send'),
  asyncHandler(async (req, res) => {
    const audience = String(req.body?.audience || 'all');
    if (!['all', 'trainees', 'captains', 'user'].includes(audience)) throw badRequest('الجمهور غير صالح');
    const title = text(req.body, 'title', { required: true, max: 160 });
    const body = text(req.body, 'body', { max: 1000 });
    const type = String(req.body?.type || 'info');

    let userIds;
    if (audience === 'user') {
      assertUuid(req.body?.userId, 'معرّف المستخدم');
      const { rows } = await query('SELECT id FROM users WHERE id = $1', [req.body.userId]);
      if (!rows[0]) throw notFound('المستخدم مش موجود');
      userIds = [rows[0].id];
    } else {
      const role = audience === 'trainees' ? 'trainee' : audience === 'captains' ? 'captain' : null;
      const { rows } = await query(
        `SELECT id FROM users WHERE suspended_at IS NULL ${role ? 'AND role = $1' : ''} LIMIT 5000`,
        role ? [role] : []
      );
      userIds = rows.map((r) => r.id);
    }

    for (const id of userIds) await notifyUser(id, title, body, type);
    await recordAudit(req, {
      action: 'notification.broadcast',
      entity: 'notification',
      summary: `إشعار «${title}» لـ ${audience} (${userIds.length} مستخدم)`,
    });
    res.json({ ok: true, recipients: userIds.length, pushConfigured: push.isConfigured() });
  })
);

/* ------------------------------------------------------------------- content */

/** GET /api/admin/content */
router.get(
  '/content',
  requirePermission('content.manage'),
  asyncHandler(async (_req, res) => {
    const { rows } = await query('SELECT * FROM content_pages ORDER BY slug');
    res.json({
      pages: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        titleAr: r.title_ar,
        titleEn: r.title_en,
        bodyAr: r.body_ar,
        bodyEn: r.body_en,
        published: r.published,
        updatedAt: iso(r.updated_at),
      })),
    });
  })
);

/** PUT /api/admin/content/:slug */
router.put(
  '/content/:slug',
  requirePermission('content.manage'),
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!slug) throw badRequest('اسم الصفحة غير صالح');
    const titleAr = text(req.body, 'titleAr', { required: true, max: 200 });
    const titleEn = text(req.body, 'titleEn', { required: true, max: 200 });
    const bodyAr = text(req.body, 'bodyAr', { max: 20000 });
    const bodyEn = text(req.body, 'bodyEn', { max: 20000 });
    const published = bool(req.body?.published) ?? false;

    const { rows } = await query(
      `INSERT INTO content_pages (slug, title_ar, title_en, body_ar, body_en, published, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now())
       ON CONFLICT (slug) DO UPDATE
         SET title_ar = EXCLUDED.title_ar, title_en = EXCLUDED.title_en,
             body_ar = EXCLUDED.body_ar, body_en = EXCLUDED.body_en,
             published = EXCLUDED.published, updated_by = EXCLUDED.updated_by, updated_at = now()
       RETURNING *`,
      [slug, titleAr, titleEn, bodyAr, bodyEn, published, req.admin.id]
    );
    await recordAudit(req, { action: 'content.update', entity: 'content', entityId: slug, summary: `تعديل صفحة ${slug}` });
    res.json({ page: { id: rows[0].id, slug: rows[0].slug, published: rows[0].published } });
  })
);

/* --------------------------------------------------------------- staff & roles */

/** GET /api/admin/staff */
router.get(
  '/staff',
  requirePermission('staff.manage'),
  asyncHandler(async (_req, res) => {
    const [admins, roles] = await Promise.all([
      query(
        `SELECT a.id, a.name, a.email, a.active, a.last_login_at, a.created_at, r.id AS role_id, r.key AS role_key,
                r.name_ar AS role_name_ar, r.name_en AS role_name_en
           FROM admin_users a JOIN admin_roles r ON r.id = a.role_id
          ORDER BY a.created_at`
      ),
      query('SELECT * FROM admin_roles ORDER BY is_system DESC, key'),
    ]);
    res.json({
      staff: admins.rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        active: r.active,
        lastLoginAt: iso(r.last_login_at),
        createdAt: iso(r.created_at),
        role: { id: r.role_id, key: r.role_key, nameAr: r.role_name_ar, nameEn: r.role_name_en },
      })),
      roles: roles.rows.map((r) => ({
        id: r.id,
        key: r.key,
        nameAr: r.name_ar,
        nameEn: r.name_en,
        description: r.description,
        permissions: r.permissions || [],
        isSystem: r.is_system,
      })),
    });
  })
);

/** POST /api/admin/staff */
router.post(
  '/staff',
  requirePermission('staff.manage'),
  asyncHandler(async (req, res) => {
    const name = text(req.body, 'name', { required: true, max: 120 });
    const email = text(req.body, 'email', { required: true, max: 160 }).toLowerCase();
    const password = String(req.body?.password || '');
    const problem = passwordProblem(password);
    if (problem) throw badRequest(problem);
    assertUuid(req.body?.roleId, 'معرّف الدور');

    const clash = await query('SELECT id FROM admin_users WHERE lower(email) = $1', [email]);
    if (clash.rows[0]) throw conflict('الإيميل ده مستخدم لموظف تاني');

    const { rows } = await query(
      `INSERT INTO admin_users (name, email, password_hash, role_id) VALUES ($1, $2, $3, $4) RETURNING id, name, email`,
      [name, email, await hashPassword(password), req.body.roleId]
    );
    await recordAudit(req, { action: 'staff.create', entity: 'staff', entityId: rows[0].id, summary: `إضافة موظف ${name} (${email})` });
    res.status(201).json({ staff: rows[0] });
  })
);

/** PATCH /api/admin/staff/:id */
router.patch(
  '/staff/:id',
  requirePermission('staff.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الموظف');
    const { rows } = await query('SELECT * FROM admin_users WHERE id = $1', [req.params.id]);
    const target = rows[0];
    if (!target) throw notFound('الموظف مش موجود');
    if (target.id === req.admin.id && req.body?.active === false) throw badRequest('مش ممكن توقف حسابك انت');
    if (target.id === req.admin.id && req.body?.roleId) throw badRequest('مش ممكن تغير دورك انت');

    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (req.body?.name !== undefined) set('name', text(req.body, 'name', { required: true, max: 120 }));
    if (req.body?.roleId !== undefined) set('role_id', assertUuid(req.body.roleId, 'معرّف الدور'));
    if (req.body?.active !== undefined) set('active', bool(req.body.active) ?? true);
    if (req.body?.password) {
      const problem = passwordProblem(String(req.body.password));
      if (problem) throw badRequest(problem);
      set('password_hash', await hashPassword(String(req.body.password)));
    }
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(target.id);
    await query(`UPDATE admin_users SET ${updates.join(', ')}, updated_at = now() WHERE id = $${values.length}`, values);
    await recordAudit(req, { action: 'staff.update', entity: 'staff', entityId: target.id, summary: `تعديل موظف ${target.name}` });
    res.json({ ok: true });
  })
);

/** POST /api/admin/roles */
router.post(
  '/roles',
  requirePermission('staff.manage'),
  asyncHandler(async (req, res) => {
    const nameAr = text(req.body, 'nameAr', { required: true, max: 80 });
    const nameEn = text(req.body, 'nameEn', { required: true, max: 80 });
    const key = text(req.body, 'key', { max: 40 }).toLowerCase().replace(/[^a-z0-9_-]/g, '') || `role_${Date.now()}`;
    const permissions = normalisePermissions(req.body?.permissions);
    if (!permissions.length) throw badRequest('اختار صلاحية واحدة على الأقل');

    const { rows } = await query(
      `INSERT INTO admin_roles (key, name_ar, name_en, description, permissions, is_system)
       VALUES ($1, $2, $3, $4, $5, false) RETURNING *`,
      [key, nameAr, nameEn, text(req.body, 'description', { max: 300 }), permissions]
    );
    await recordAudit(req, { action: 'role.create', entity: 'role', entityId: rows[0].id, summary: `إنشاء دور ${nameAr} (${permissions.length} صلاحية)` });
    res.status(201).json({ role: { id: rows[0].id, key: rows[0].key, permissions: rows[0].permissions } });
  })
);

/** PATCH /api/admin/roles/:id — system roles keep their permissions fixed. */
router.patch(
  '/roles/:id',
  requirePermission('staff.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الدور');
    const { rows } = await query('SELECT * FROM admin_roles WHERE id = $1', [req.params.id]);
    const role = rows[0];
    if (!role) throw notFound('الدور مش موجود');
    if (role.is_system && req.body?.permissions !== undefined) throw badRequest('الأدوار الأساسية صلاحياتها ثابتة');

    const updates = [];
    const values = [];
    const set = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };
    if (req.body?.nameAr !== undefined) set('name_ar', text(req.body, 'nameAr', { required: true, max: 80 }));
    if (req.body?.nameEn !== undefined) set('name_en', text(req.body, 'nameEn', { required: true, max: 80 }));
    if (req.body?.description !== undefined) set('description', text(req.body, 'description', { max: 300 }));
    if (req.body?.permissions !== undefined) {
      const permissions = normalisePermissions(req.body.permissions);
      if (!permissions.length) throw badRequest('اختار صلاحية واحدة على الأقل');
      set('permissions', permissions);
    }
    if (!updates.length) throw badRequest('مفيش أي حاجة تتعدل');
    values.push(role.id);
    await query(`UPDATE admin_roles SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
    await recordAudit(req, { action: 'role.update', entity: 'role', entityId: role.id, summary: `تعديل دور ${role.name_ar}` });
    res.json({ ok: true });
  })
);

/** DELETE /api/admin/roles/:id */
router.delete(
  '/roles/:id',
  requirePermission('staff.manage'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الدور');
    const { rows } = await query('SELECT * FROM admin_roles WHERE id = $1', [req.params.id]);
    const role = rows[0];
    if (!role) throw notFound('الدور مش موجود');
    if (role.is_system) throw badRequest('مش ممكن تحذف دور أساسي');
    const used = await query('SELECT count(*)::int AS n FROM admin_users WHERE role_id = $1', [role.id]);
    if (used.rows[0].n > 0) throw conflict('فيه موظفين على الدور ده، انقلهم الأول');
    await query('DELETE FROM admin_roles WHERE id = $1', [role.id]);
    await recordAudit(req, { action: 'role.delete', entity: 'role', entityId: role.id, summary: `حذف دور ${role.name_ar}` });
    res.json({ ok: true });
  })
);

/* --------------------------------------------------------------- statistics */

/** GET /api/admin/stats?from=&to= — the reports page. */
router.get(
  '/stats',
  requirePermission('stats.view'),
  asyncHandler(async (req, res) => {
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 30 * 86_400_000);
    const to = req.query.to ? new Date(String(req.query.to)) : new Date();
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw badRequest('التاريخ غير صالح');

    const [byMethod, byStatus, signups, topCaptains, sessions, reviewDist, totals] = await Promise.all([
      query(
        `SELECT method, count(*)::int AS count, COALESCE(SUM(amount), 0)::numeric AS amount
           FROM payments WHERE status = 'verified' AND created_at BETWEEN $1 AND $2
          GROUP BY method ORDER BY amount DESC`,
        [from, to]
      ),
      query(
        `SELECT status, count(*)::int AS count, COALESCE(SUM(price), 0)::numeric AS value
           FROM subscriptions WHERE created_at BETWEEN $1 AND $2 GROUP BY status`,
        [from, to]
      ),
      query(
        `SELECT d::date AS day,
                (SELECT count(*)::int FROM users u WHERE u.role = 'trainee' AND u.created_at::date = d::date) AS trainees,
                (SELECT count(*)::int FROM users u WHERE u.role = 'captain' AND u.created_at::date = d::date) AS captains
           FROM generate_series($1::date, $2::date, interval '1 day') d ORDER BY day`,
        [from, to]
      ),
      query(
        `SELECT c.id, c.name, COALESCE(SUM(pay.amount), 0)::numeric AS revenue, count(pay.id)::int AS payments
           FROM users c JOIN payments pay ON pay.captain_id = c.id AND pay.status = 'verified'
            AND pay.created_at BETWEEN $1 AND $2
          GROUP BY c.id, c.name ORDER BY revenue DESC LIMIT 10`,
        [from, to]
      ),
      query(
        `SELECT status, count(*)::int AS count FROM sessions WHERE scheduled_at BETWEEN $1 AND $2 GROUP BY status`,
        [from, to]
      ),
      query(`SELECT rating, count(*)::int AS count FROM reviews WHERE status = 'published' GROUP BY rating ORDER BY rating DESC`),
      query(
        `SELECT
           (SELECT COALESCE(SUM(amount), 0)::numeric FROM payments WHERE status = 'verified' AND created_at BETWEEN $1 AND $2) AS revenue,
           (SELECT count(*)::int FROM payments WHERE status = 'verified' AND created_at BETWEEN $1 AND $2) AS verified_payments,
           (SELECT count(*)::int FROM payments WHERE status IN ('pending', 'under_review') AND created_at BETWEEN $1 AND $2) AS pending_payments,
           (SELECT count(*)::int FROM users WHERE role = 'trainee' AND created_at BETWEEN $1 AND $2) AS new_trainees,
           (SELECT count(*)::int FROM users WHERE role = 'captain' AND created_at BETWEEN $1 AND $2) AS new_captains,
           (SELECT count(*)::int FROM captain_profiles WHERE verification_status = 'approved') AS approved_captains`,
        [from, to]
      ),
    ]);

    res.json({
      range: { from: from.toISOString(), to: to.toISOString() },
      totals: {
        revenue: num(totals.rows[0].revenue),
        verifiedPayments: totals.rows[0].verified_payments,
        pendingPayments: totals.rows[0].pending_payments,
        newTrainees: totals.rows[0].new_trainees,
        newCaptains: totals.rows[0].new_captains,
        approvedCaptains: totals.rows[0].approved_captains,
      },
      paymentsByMethod: byMethod.rows.map((r) => ({ method: r.method, count: r.count, amount: num(r.amount) })),
      subscriptionsByStatus: byStatus.rows.map((r) => ({ status: r.status, count: r.count, value: num(r.value) })),
      signups: signups.rows.map((r) => ({
        day: r.day instanceof Date ? r.day.toISOString().slice(0, 10) : String(r.day).slice(0, 10),
        trainees: r.trainees,
        captains: r.captains,
      })),
      topCaptains: topCaptains.rows.map((r) => ({ id: r.id, name: r.name, revenue: num(r.revenue), payments: r.payments })),
      sessionsByStatus: sessions.rows.map((r) => ({ status: r.status, count: r.count })),
      reviewDistribution: reviewDist.rows.map((r) => ({ rating: r.rating, count: r.count })),
    });
  })
);

/** GET /api/admin/stats/export?type= — a CSV a person can open in Excel. */
router.get(
  '/stats/export',
  requirePermission('stats.view'),
  asyncHandler(async (req, res) => {
    const type = String(req.query.type || 'payments');
    let header;
    let rows;

    if (type === 'payments') {
      header = ['التاريخ', 'المتدرب', 'الكابتن', 'المبلغ', 'الطريقة', 'الحالة'];
      const result = await query(
        `SELECT pay.created_at, t.name AS trainee, c.name AS captain, pay.amount, pay.method, pay.status
           FROM payments pay JOIN users t ON t.id = pay.trainee_id JOIN users c ON c.id = pay.captain_id
          ORDER BY pay.created_at DESC LIMIT 5000`
      );
      rows = result.rows.map((r) => [iso(r.created_at), r.trainee, r.captain, Number(r.amount), r.method, r.status]);
    } else if (type === 'subscriptions') {
      header = ['التاريخ', 'المتدرب', 'الكابتن', 'الباقة', 'السعر', 'الحالة', 'البداية', 'النهاية'];
      const result = await query(
        `SELECT s.created_at, t.name AS trainee, c.name AS captain, p.name AS plan, s.price, s.status, s.start_date, s.end_date
           FROM subscriptions s JOIN users t ON t.id = s.trainee_id JOIN users c ON c.id = s.captain_id
           LEFT JOIN plans p ON p.id = s.plan_id ORDER BY s.created_at DESC LIMIT 5000`
      );
      rows = result.rows.map((r) => [iso(r.created_at), r.trainee, r.captain, r.plan || '', Number(r.price), r.status, iso(r.start_date) || '', iso(r.end_date) || '']);
    } else if (type === 'users') {
      header = ['التاريخ', 'الاسم', 'الدور', 'الموبايل', 'الإيميل', 'المدينة', 'موقوف'];
      const result = await query(
        `SELECT created_at, name, role, phone, email, city, suspended_at FROM users ORDER BY created_at DESC LIMIT 5000`
      );
      rows = result.rows.map((r) => [iso(r.created_at), r.name, r.role, r.phone || '', r.email || '', r.city || '', r.suspended_at ? 'نعم' : 'لا']);
    } else if (type === 'bookings') {
      header = ['الموعد', 'الكابتن', 'المتدرب', 'المدة', 'الحالة'];
      const result = await query(
        `SELECT s.scheduled_at, c.name AS captain, t.name AS trainee, s.duration_minutes, s.status
           FROM sessions s JOIN users c ON c.id = s.captain_id JOIN users t ON t.id = s.trainee_id
          ORDER BY s.scheduled_at DESC LIMIT 5000`
      );
      rows = result.rows.map((r) => [iso(r.scheduled_at), r.captain, r.trainee, r.duration_minutes, r.status]);
    } else {
      throw badRequest('نوع التقرير غير معروف');
    }

    const escape = (value) => {
      const asText = value === null || value === undefined ? '' : String(value);
      return /[",\n]/.test(asText) ? `"${asText.replace(/"/g, '""')}"` : asText;
    };
    const csv = ['\ufeff' + header.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n');
    res.setHeader('content-type', 'text/csv; charset=utf-8');
    res.setHeader('content-disposition', `attachment; filename="sportak-${type}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  })
);

/* ------------------------------------------------------------------ settings */

/** GET /api/admin/settings */
router.get(
  '/settings',
  requirePermission('settings.manage'),
  asyncHandler(async (_req, res) => {
    const { rows } = await query('SELECT key, value, updated_at FROM platform_settings ORDER BY key');
    res.json({
      settings: rows.map((r) => ({ key: r.key, value: r.value, updatedAt: iso(r.updated_at) })),
      pushConfigured: push.isConfigured(),
    });
  })
);

/** PUT /api/admin/settings/:key */
router.put(
  '/settings/:key',
  requirePermission('settings.manage'),
  asyncHandler(async (req, res) => {
    const key = String(req.params.key || '').replace(/[^a-z_]/g, '');
    if (!key) throw badRequest('اسم الإعداد غير صالح');
    const value = req.body?.value;
    if (value === undefined || value === null || typeof value !== 'object') throw badRequest('القيمة لازم تكون كائن JSON');
    const { rows } = await query(
      `INSERT INTO platform_settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()
       RETURNING key, value, updated_at`,
      [key, JSON.stringify(value), req.admin.id]
    );
    await recordAudit(req, { action: 'settings.update', entity: 'settings', entityId: key, summary: `تعديل إعدادات ${key}`, details: value });
    res.json({ setting: { key: rows[0].key, value: rows[0].value, updatedAt: iso(rows[0].updated_at) } });
  })
);

/* --------------------------------------------------------------- audit trail */

/** GET /api/admin/audit */
router.get(
  '/audit',
  requirePermission('audit.view'),
  asyncHandler(async (req, res) => {
    const { limit, page, offset } = paging(req, 30);
    const values = [];
    let where = 'WHERE true';
    if (req.query.q) {
      values.push(like(req.query.q));
      where += ` AND (summary ILIKE $${values.length} OR admin_name ILIKE $${values.length} OR action ILIKE $${values.length})`;
    }
    if (req.query.entity) {
      values.push(req.query.entity);
      where += ` AND entity = $${values.length}`;
    }
    if (req.query.adminId) {
      values.push(req.query.adminId);
      where += ` AND admin_id = $${values.length}`;
    }
    if (req.query.from) {
      values.push(req.query.from);
      where += ` AND created_at >= $${values.length}`;
    }
    if (req.query.to) {
      values.push(req.query.to);
      where += ` AND created_at <= $${values.length}`;
    }
    const total = await query(`SELECT count(*)::int AS n FROM admin_audit_log ${where}`, values);
    values.push(limit, offset);
    const { rows } = await query(
      `SELECT * FROM admin_audit_log ${where} ORDER BY created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    res.json({
      entries: rows.map((r) => ({
        id: r.id,
        adminName: r.admin_name,
        adminRole: r.admin_role,
        action: r.action,
        entity: r.entity,
        entityId: r.entity_id,
        summary: r.summary,
        details: r.details,
        ip: r.ip,
        createdAt: iso(r.created_at),
      })),
      ...pageMeta(total.rows[0].n, { limit, page }),
    });
  })
);

module.exports = router;
