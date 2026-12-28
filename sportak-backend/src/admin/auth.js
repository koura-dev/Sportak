'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db/pool');
const { ApiError } = require('../lib/errors');
const { allows } = require('./permissions');

const AUDIENCE = 'sportak-admin';

const unauthorized = (message = 'سجل دخول الإدارة الأول') => new ApiError(401, 'unauthorized', message);
const forbidden = (message = 'مالكش صلاحية على الحاجة دي') => new ApiError(403, 'forbidden', message);

/** Signs an admin access token. Short lived: an admin session is not a user session. */
function signAdminToken(admin, role) {
  return jwt.sign(
    { sub: admin.id, typ: 'admin', role: role.key },
    config.admin.jwtSecret,
    { expiresIn: config.admin.ttl, audience: AUDIENCE }
  );
}

/** Loads the staff row together with its role, or null when gone/inactive. */
async function loadAdmin(id) {
  const { rows } = await query(
    `SELECT a.*, r.key AS role_key, r.name_ar AS role_name_ar, r.name_en AS role_name_en,
            r.permissions, r.is_system
       FROM admin_users a
       JOIN admin_roles r ON r.id = a.role_id
      WHERE a.id = $1`,
    [id]
  );
  const row = rows[0];
  if (!row || !row.active) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    active: row.active,
    lastLoginAt: row.last_login_at,
    role: {
      id: row.role_id,
      key: row.role_key,
      nameAr: row.role_name_ar,
      nameEn: row.role_name_en,
      permissions: row.permissions || [],
      isSystem: row.is_system,
    },
  };
}

/**
 * Authenticates the caller as staff. The role is re-read from the database on
 * every request, so removing a permission takes effect immediately instead of
 * waiting for the token to expire.
 */
async function requireAdmin(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthorized();

    let payload;
    try {
      payload = jwt.verify(token, config.admin.jwtSecret, { audience: AUDIENCE });
    } catch (err) {
      throw unauthorized(err.name === 'TokenExpiredError' ? 'الجلسة انتهت، سجل دخول تاني' : 'التوكن غير صالح');
    }
    if (payload.typ !== 'admin') throw unauthorized();

    const admin = await loadAdmin(payload.sub);
    if (!admin) throw unauthorized('الحساب ده مش موجود أو موقوف');
    req.admin = admin;
    return next();
  } catch (err) {
    return next(err);
  }
}

/** Allows the request only when the admin's role covers one of `perms`. */
function requirePermission(...perms) {
  return (req, _res, next) => {
    if (!req.admin) return next(unauthorized());
    const ok = perms.some((p) => allows(req.admin.role.permissions, p));
    if (!ok) return next(forbidden('الصلاحية دي مش متاحة لدورك'));
    return next();
  };
}

module.exports = { signAdminToken, requireAdmin, requirePermission, loadAdmin, unauthorized, forbidden, AUDIENCE };
