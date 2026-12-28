'use strict';

/**
 * Password reset.
 *
 * The request endpoint answers the same way whether or not the account exists,
 * so it cannot be used to find out who has an account. The token is random,
 * stored only as a SHA-256 hash, valid for one hour and single use. Consuming it
 * revokes every refresh token the account holds, so a stolen session ends with
 * the password change.
 */

const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { query } = require('../db/pool');
const { hashPassword, passwordProblem } = require('../auth/passwords');
const { asyncHandler, normalisePhone, normaliseEmail } = require('../lib/http');
const { badRequest } = require('../lib/errors');
const mailer = require('../lib/mailer');

const router = express.Router();

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/** Five requests per hour per address: enough for a real person, useless for probing. */
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'rate_limited', message: 'حاول تاني بعد شوية' } },
});

const TTL_MINUTES = 60;

function baseUrl() {
  return (process.env.PUBLIC_API_URL || 'https://sportak-api-kappa.vercel.app').replace(/\/+$/, '');
}

async function findUser(identifier) {
  const value = String(identifier || '').trim();
  if (!value) return null;
  if (value.includes('@')) {
    const email = normaliseEmail(value);
    if (!email) return null;
    const { rows } = await query('SELECT id, name, email FROM users WHERE lower(email) = $1', [email]);
    return rows[0] || null;
  }
  const phone = normalisePhone(value);
  if (!phone) return null;
  const { rows } = await query('SELECT id, name, email FROM users WHERE phone = $1', [phone]);
  return rows[0] || null;
}

/** POST /api/auth/forgot-password { identifier } — always the same answer. */
router.post(
  '/forgot-password',
  resetLimiter,
  asyncHandler(async (req, res) => {
    const answer = {
      ok: true,
      message: 'لو البيانات دي مسجلة عندنا، بعتنالك كود إعادة التعيين على الإيميل.',
    };

    let user = null;
    try {
      user = await findUser(req.body?.identifier);
    } catch {
      user = null;
    }

    // No account, or no address to send to: the caller still sees the same body.
    if (!user || !user.email) return res.json(answer);

    const token = crypto.randomBytes(32).toString('hex');
    await query('UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [user.id]);
    await query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + ($3 || ' minutes')::interval)`,
      [user.id, sha256(token), String(TTL_MINUTES)]
    );

    const link = `${baseUrl()}/api/auth/reset-password?token=${encodeURIComponent(token)}`;
    const mail = mailer.resetEmail({ name: user.name, link, code: token.slice(0, 8), minutes: TTL_MINUTES });
    const sent = await mailer.send({ to: user.email, ...mail });
    if (!sent.sent) console.error('[reset] email not sent:', sent.reason);

    return res.json(answer);
  })
);

/** POST /api/auth/reset-password { token, password } */
router.post(
  '/reset-password',
  resetLimiter,
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token || '').trim();
    const password = req.body?.password;
    if (!token) throw badRequest('الكود ناقص');
    const problem = passwordProblem(password);
    if (problem) throw badRequest(problem);

    const { rows } = await query(
      `SELECT * FROM password_resets
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
      [sha256(token)]
    );
    const reset = rows[0];
    if (!reset) throw badRequest('الكود غلط أو انتهت صلاحيته. اطلب كود جديد.');

    const hash = await hashPassword(password);
    await query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [reset.user_id, hash]);
    await query('UPDATE password_resets SET used_at = now() WHERE id = $1', [reset.id]);
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [reset.user_id]);

    res.json({ ok: true, message: 'كلمة السر اتغيرت. تقدر تسجل دخول بالكلمة الجديدة.' });
  })
);

/**
 * GET /api/auth/reset-password?token=… — the link in the email. It answers with a
 * small page so the reset works from any device, app installed or not.
 */
router.get(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const token = String(req.query.token || '').slice(0, 200);
    const page = (title, body, extra = '') =>
      `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
       <meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
       <body style="font-family:system-ui,sans-serif;background:#0B0F17;color:#E9EDF5;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0">
       <div style="width:min(420px,92vw);padding:26px;background:#141A24;border-radius:18px">
         <h1 style="font-size:20px;margin:0 0 10px">${title}</h1>
         <p style="color:#9AA6BF;line-height:1.7;margin:0 0 16px">${body}</p>${extra}
       </div></body></html>`;

    if (!token) return res.status(400).send(page('الرابط ناقص', 'افتح الرابط من الإيميل تاني.'));

    const { rows } = await query(
      `SELECT id FROM password_resets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
      [sha256(token)]
    );
    if (!rows[0]) {
      return res
        .status(400)
        .send(page('الرابط مش صالح', 'الكود غلط أو انتهت صلاحيته. اطلب كود جديد من التطبيق.'));
    }

    const form = `
      <form method="POST" action="/api/auth/reset-password-form" style="display:grid;gap:10px">
        <input type="hidden" name="token" value="${token}">
        <input name="password" type="password" minlength="8" required placeholder="كلمة السر الجديدة"
          style="padding:13px;border-radius:12px;border:1px solid #2A3446;background:#0B0F17;color:#E9EDF5;font-size:15px">
        <button type="submit" style="padding:13px;border:0;border-radius:12px;background:#F97316;color:#fff;font-size:15px;font-weight:700">احفظ كلمة السر</button>
      </form>`;
    return res.send(page('كلمة سر جديدة', 'اكتب كلمة السر الجديدة (8 حروف على الأقل).', form));
  })
);

/** POST /api/auth/reset-password-form — the HTML form above, so the page works without JavaScript. */
router.post(
  '/reset-password-form',
  resetLimiter,
  express.urlencoded({ extended: false }),
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token || '').trim();
    const password = req.body?.password;
    const page = (title, body) =>
      `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
       <body style="font-family:system-ui,sans-serif;background:#0B0F17;color:#E9EDF5;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0">
       <div style="text-align:center;padding:26px"><h1 style="font-size:20px">${title}</h1><p style="color:#9AA6BF">${body}</p></div></body></html>`;

    const problem = passwordProblem(password);
    if (problem) return res.status(400).send(page('كلمة السر مش مقبولة', problem));

    const { rows } = await query(
      `SELECT * FROM password_resets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
      [sha256(token)]
    );
    if (!rows[0]) return res.status(400).send(page('الرابط مش صالح', 'اطلب كود جديد من التطبيق.'));

    const hash = await hashPassword(password);
    await query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [rows[0].user_id, hash]);
    await query('UPDATE password_resets SET used_at = now() WHERE id = $1', [rows[0].id]);
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [rows[0].user_id]);

    return res.send(page('تم', 'كلمة السر اتغيرت. ارجع للتطبيق وسجل دخول بالكلمة الجديدة.'));
  })
);

module.exports = { router, resetLimiter };
