'use strict';

const helmet = require('helmet');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

/**
 * Security headers. This is a JSON API, so the browser-facing defaults
 * (CSP, COEP) would only get in the way; the rest still applies.
 */
const securityHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'no-referrer' },
  hsts: { maxAge: 15552000, includeSubDomains: true, preload: false },
});

/** Broad limiter: stops one client hammering the whole API. */
const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: Number(process.env.RATE_LIMIT_API_MAX || 300),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'rate_limited', message: 'طلبات كتير في وقت قصير، حاول بعد شوية' } },
});

/**
 * Login / register limiter: slows password guessing. Successful logins are not
 * counted, so a normal user never hits it.
 */
const authLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_AUTH_WINDOW_MS || 15 * 60_000),
  limit: Number(process.env.RATE_LIMIT_AUTH_MAX || 20),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  // ipKeyGenerator normalises IPv6 to the /64 subnet, otherwise an attacker can
  // rotate through addresses in one allocation and never hit the limit.
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip)}:${String(req.body?.identifier || req.body?.phone || '').slice(0, 40)}`,
  message: { error: { code: 'rate_limited', message: 'محاولات كتير، استنى ربع ساعة وحاول تاني' } },
});

module.exports = { securityHeaders, apiLimiter, authLimiter };
