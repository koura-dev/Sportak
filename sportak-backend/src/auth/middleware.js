'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const { unauthorized, forbidden } = require('../lib/errors');

/** Attaches req.user = { id, role } for a valid Bearer access token. */
function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthorized('محتاج تسجل دخول الأول'));

  try {
    const payload = jwt.verify(token, config.jwt.accessSecret);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return next(unauthorized(expired ? 'الجلسة انتهت، سجل دخول تاني' : 'التوكن غير صالح'));
  }
}

/** Optional auth: sets req.user when a valid token is present, never rejects. */
function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, config.jwt.accessSecret);
      req.user = { id: payload.sub, role: payload.role };
    } catch (_) {
      /* ignore an invalid token on a public route */
    }
  }
  next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden('الصفحة دي للكباتن بس'));
    return next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole };
