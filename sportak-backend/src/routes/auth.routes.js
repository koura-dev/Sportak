'use strict';

const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const config = require('../config');
const { query, transaction } = require('../db/pool');
const { hashPassword, verifyPassword, passwordProblem } = require('../auth/passwords');
const { buildTokenPair, findRefreshToken, revokeRefreshToken, verifyRefreshToken } = require('../auth/tokens');
const { requireAuth } = require('../auth/middleware');
const { asyncHandler, str, normalisePhone, normaliseEmail } = require('../lib/http');
const { badRequest, unauthorized, conflict, notFound, forbidden } = require('../lib/errors');
const serialize = require('../lib/serialize');
const mailer = require('../lib/mailer');

const router = express.Router();
const googleClient = new OAuth2Client();

/** Every audience a Google ID token may legitimately carry for this project. */
function googleAudiences() {
  return [config.google.clientId, ...config.google.androidClientIds].filter(Boolean);
}

async function findUserByIdentifier(identifier) {
  const value = String(identifier || '').trim();
  if (!value) return null;

  if (value.includes('@')) {
    const email = normaliseEmail(value);
    if (!email) return null;
    const { rows } = await query('SELECT * FROM users WHERE lower(email) = $1', [email]);
    return rows[0] || null;
  }

  const phone = normalisePhone(value);
  if (!phone) return null;
  const { rows } = await query('SELECT * FROM users WHERE phone = $1', [phone]);
  return rows[0] || null;
}

/**
 * POST /api/auth/register
 * { role, name, phone?, email?, password, sport?, city?, goal?, title?, category?, experienceYears? }
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const role = body.role === 'captain' ? 'captain' : 'trainee';
    const name = str(body, 'name', { max: 120, label: 'الاسم' });
    const password = body.password;

    const problem = passwordProblem(password);
    if (problem) throw badRequest(problem);

    const phone = body.phone ? normalisePhone(body.phone) : null;
    const email = body.email ? normaliseEmail(body.email) : null;
    if (body.phone && !phone) throw badRequest('رقم الموبايل غير صحيح');
    if (body.email && !email) throw badRequest('الإيميل غير صحيح');
    if (!phone && !email) throw badRequest('لازم رقم موبايل أو إيميل');

    if (phone) {
      const existing = await query('SELECT id FROM users WHERE phone = $1', [phone]);
      if (existing.rows[0]) throw conflict('الرقم ده متسجل قبل كده');
    }
    if (email) {
      const existing = await query('SELECT id FROM users WHERE lower(email) = $1', [email]);
      if (existing.rows[0]) throw conflict('الإيميل ده متسجل قبل كده');
    }

    const passwordHash = await hashPassword(password);

    const user = await transaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO users (role, name, phone, email, password_hash, sport, city, goal, level, age, avatar_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          role,
          name,
          phone,
          email,
          passwordHash,
          body.sport || null,
          body.city || null,
          body.goal || null,
          body.level || null,
          Number.isFinite(Number(body.age)) && body.age ? Number(body.age) : null,
          body.avatarUrl || null,
        ]
      );

      if (role === 'captain') {
        await client.query(
          `INSERT INTO captain_profiles (user_id, title, category, experience_years, bio, tags)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            inserted.rows[0].id,
            body.title || 'مدرب شخصي',
            body.category || body.sport || 'فتنس',
            Number(body.experienceYears) || 0,
            body.bio || '',
            Array.isArray(body.tags) ? body.tags : [],
          ]
        );
      }

      return inserted.rows[0];
    });

    const tokens = await buildTokenPair(user, req.headers['user-agent']);
    const verification = await issueVerification(user).catch((err) => {
      console.error('[auth] verification email failed', err.message);
      return null;
    });
    res.status(201).json({
      user: serialize.user(user),
      tokens,
      verification: { sent: Boolean(verification?.sent), email: user.email || null },
    });
  })
);


/**
 * POST /api/auth/google  { idToken, role?, phone? }
 *
 * The ID token is verified against Google's keys here, on the server. Nothing
 * the client claims about who it is gets trusted: the subject id comes from the
 * verified payload, and the app only ever receives our own tokens.
 */
router.post(
  '/google',
  asyncHandler(async (req, res) => {
    const audiences = googleAudiences();
    if (!audiences.length) {
      throw badRequest('تسجيل الدخول بجوجل مش متظبط على السيرفر (GOOGLE_CLIENT_ID ناقص)');
    }

    const idToken = str(req.body, 'idToken', { max: 8192, label: 'idToken' });

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken, audience: audiences });
      payload = ticket.getPayload();
    } catch (_) {
      throw unauthorized('توكن جوجل غير صالح أو منتهي');
    }

    if (!payload?.sub) throw unauthorized('توكن جوجل غير صالح');
    if (payload.email && payload.email_verified === false) {
      throw unauthorized('إيميل جوجل غير متحقق');
    }

    const role = req.body?.role === 'captain' ? 'captain' : req.body?.role === 'trainee' ? 'trainee' : null;
    const email = payload.email ? normaliseEmail(payload.email) : null;

    let user = (await query('SELECT * FROM users WHERE google_sub = $1', [payload.sub])).rows[0];

    // An existing password account with the same verified email is linked to the
    // Google account instead of creating a duplicate.
    if (!user && email) {
      user = (await query('SELECT * FROM users WHERE lower(email) = $1', [email])).rows[0];
      if (user) {
        await query('UPDATE users SET google_sub = $2 WHERE id = $1 AND google_sub IS NULL', [user.id, payload.sub]);
      }
    }

    if (user && !user.email_verified_at) {
      await query('UPDATE users SET email_verified_at = now() WHERE id = $1', [user.id]);
      user.email_verified_at = new Date();
    }

    if (!user) {
      if (!role) throw badRequest('حدد نوع الحساب (captain أو trainee)');

      const phone = req.body?.phone ? normalisePhone(req.body.phone) : null;
      if (req.body?.phone && !phone) throw badRequest('رقم الموبايل غير صحيح');

      user = await transaction(async (client) => {
        const inserted = await client.query(
          `INSERT INTO users (role, name, phone, email, password_hash, avatar_url, google_sub, auth_provider, goal, city)
           VALUES ($1, $2, $3, $4, NULL, $5, $6, 'google', $7, $8)
           RETURNING *`,
          [
            role,
            payload.name || (email ? email.split('@')[0] : 'مستخدم سبورتاك'),
            phone,
            email,
            payload.picture || null,
            payload.sub,
            req.body?.goal || null,
            req.body?.city || null,
          ]
        );

        if (role === 'captain') {
          await client.query(
            `INSERT INTO captain_profiles (user_id, title, category, experience_years)
             VALUES ($1, 'مدرب شخصي', 'فتنس', 0)`,
            [inserted.rows[0].id]
          );
        }
        return inserted.rows[0];
      });
    }

    const tokens = await buildTokenPair(user, req.headers['user-agent']);
    res.json({ user: serialize.user(user), tokens, isNewUser: Boolean(role) && !user.password_hash });
  })
);

/**
 * POST /api/auth/login  { identifier, password }
 * identifier accepts either the phone number or the email address.
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const identifier = str(req.body, 'identifier', { max: 200, label: 'رقم الموبايل أو الإيميل' });
    const password = req.body?.password;

    const user = await findUserByIdentifier(identifier);

    // Always run a comparison, even when the account does not exist, so the
    // response time does not reveal whether the identifier is registered.
    const dummyHash = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8.8b0U9xHf3Zt0i8o9y7J0i8bQ9r0e';
    const ok = await verifyPassword(password || '', user?.password_hash || dummyHash);

    if (!user || !ok) throw unauthorized('الرقم أو كلمة السر غلط');
    if (user.suspended_at) throw forbidden(user.suspension_reason || 'الحساب موقوف مؤقتًا، كلم الدعم');

    const tokens = await buildTokenPair(user, req.headers['user-agent']);
    res.json({ user: serialize.user(user), tokens });
  })
);

/** POST /api/auth/refresh  { refreshToken } — rotates the token pair. */
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = str(req.body, 'refreshToken', { max: 2000, label: 'refreshToken' });
    const payload = verifyRefreshToken(token);
    if (!payload) throw unauthorized('الجلسة انتهت، سجل دخول تاني');

    const stored = await findRefreshToken(token);
    if (!stored) throw unauthorized('الجلسة انتهت، سجل دخول تاني');

    const { rows } = await query('SELECT * FROM users WHERE id = $1', [stored.user_id]);
    if (!rows[0]) throw notFound('المستخدم مش موجود');

    await revokeRefreshToken(token);
    const tokens = await buildTokenPair(rows[0], req.headers['user-agent']);
    res.json({ user: serialize.user(rows[0]), tokens });
  })
);

/** POST /api/auth/logout  { refreshToken } */
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = req.body?.refreshToken;
    if (token) await revokeRefreshToken(token);
    res.json({ ok: true });
  })
);

/** POST /api/auth/logout-all — revokes every session for the current user. */
router.post(
  '/logout-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { revokeAllForUser } = require('../auth/tokens');
    await revokeAllForUser(req.user.id);
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------- email verification */

const crypto = require('crypto');

function verifyLink(token) {
  const base = (process.env.PUBLIC_API_URL || 'https://sportak-api-kappa.vercel.app').replace(/\/+$/, '');
  return `${base}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
}

async function issueVerification(user) {
  if (!user?.email || user.email_verified_at) return null;
  const token = crypto.randomBytes(32).toString('hex');
  await query(
    `INSERT INTO email_verifications (token, user_id, expires_at)
     VALUES ($1, $2, now() + interval '24 hours')`,
    [token, user.id]
  );
  const mail = mailer.verificationEmail({ name: user.name, link: verifyLink(token) });
  const result = await mailer.send({ to: user.email, ...mail });
  return { token, sent: result.sent };
}

/**
 * GET /api/auth/verify-email?token=… — the link in the email. It answers with a
 * small page so a click in any mail client confirms the address.
 */
router.get(
  '/verify-email',
  asyncHandler(async (req, res) => {
    const token = String(req.query.token || '').slice(0, 200);
    const page = (title, body) =>
      `<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
       <body style="font-family:system-ui,sans-serif;background:#0B0F17;color:#E9EDF5;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
       <div style="text-align:center;padding:28px"><h1 style="font-size:22px">${title}</h1><p style="color:#9AA6BF">${body}</p></div></body></html>`;

    if (!token) return res.status(400).send(page('الرابط ناقص', 'افتح الرابط من الإيميل تاني.'));

    const { rows } = await query(
      `SELECT ev.*, u.email FROM email_verifications ev
         JOIN users u ON u.id = ev.user_id
        WHERE ev.token = $1`,
      [token]
    );
    const row = rows[0];
    if (!row) return res.status(400).send(page('الرابط غلط', 'الرابط مش صالح. اطلب رابط جديد من التطبيق.'));
    if (row.used_at) return res.send(page('الإيميل متأكد بالفعل', 'تقدر ترجع للتطبيق.'));
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(410).send(page('الرابط انتهى', 'اطلب رابط جديد من التطبيق.'));
    }

    await query('UPDATE email_verifications SET used_at = now() WHERE token = $1', [token]);
    await query('UPDATE users SET email_verified_at = now() WHERE id = $1', [row.user_id]);
    return res.send(page('تم تأكيد الإيميل', 'حسابك اتأكد. ارجع للتطبيق.'));
  })
);

/** POST /api/auth/resend-verification — a new link for the signed-in account. */
router.post(
  '/resend-verification',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const account = rows[0];
    if (!account) throw notFound('المستخدم مش موجود');
    if (!account.email) throw badRequest('مفيش إيميل على الحساب ده');
    if (account.email_verified_at) return res.json({ ok: true, alreadyVerified: true });

    const result = await issueVerification(account);
    res.json({ ok: true, sent: Boolean(result?.sent) });
  })
);

module.exports = router;
