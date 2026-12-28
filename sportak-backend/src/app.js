'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');
const { ApiError } = require('./lib/errors');
const { securityHeaders, apiLimiter, authLimiter } = require('./lib/security');

const authRoutes = require('./routes/auth.routes');
const meRoutes = require('./routes/me.routes');
const captainsRoutes = require('./routes/captains.routes');
const paymentMethods = require('./routes/payment-methods.routes');
const plansRoutes = require('./routes/plans.routes');
const subscriptionsRoutes = require('./routes/subscriptions.routes');
const sessionsRoutes = require('./routes/sessions.routes');
const programsRoutes = require('./routes/programs.routes');
const progressRoutes = require('./routes/progress.routes');
const chatRoutes = require('./routes/chat.routes');
const reviewsRoutes = require('./routes/reviews.routes');
const certificatesRoutes = require('./routes/certificates.routes');
const bookingsRoutes = require('./routes/bookings.routes');
const mealPlansRoutes = require('./routes/meal-plans.routes');
const devicesRoutes = require('./routes/devices.routes');
const miscRoutes = require('./routes/misc.routes');
const legal = require('./routes/legal.routes');
const adminRoutes = require('./routes/admin.routes');
const adminPage = require('./admin/page');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);

  // A wildcard origin is a development convenience only. In production the
  // allowed origins must be listed explicitly, otherwise any website could
  // call the API with the user's browser session.
  if (config.isProd && config.corsOrigin === '*') {
    throw new Error('CORS_ORIGIN must list the allowed origins in production (not *)');
  }
  app.use(
    cors({
      // Production never reflects an arbitrary origin: either CORS_ORIGIN names
      // the allowed origins, or cross-origin browser calls are refused. The apps
      // send Bearer tokens and do not need CORS at all.
      origin(origin, callback) {
        if (!origin) return callback(null, true); // native apps and server-to-server
        const allowed = config.corsOrigin === '*' ? [] : config.corsOrigin.split(',').map((s) => s.trim());
        if (!config.isProd && config.corsOrigin === '*') return callback(null, true);
        if (allowed.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    })
  );

  // SPORTAK FIX: Receipt and certificate images are sent as base64 JSON.
  // Apply larger limits only to these upload routes; keep the 256kb default elsewhere.
  app.use('/api/subscriptions', express.json({ limit: '2.1mb' }));
  app.use('/api/certificates', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '256kb' }));
  app.use('/', legal.router);
  app.use('/api', apiLimiter);

  // Tiny request log — enough to debug a phone pointed at the API.
  if (!config.isProd) {
    app.use((req, res, next) => {
      const started = Date.now();
      res.on('finish', () => {
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
      });
      next();
    });
  }

  app.get('/health', (_req, res) => res.json({ ok: true, env: config.env, time: new Date().toISOString() }));

  // The admin dashboard is served from this same deployment, so it is same-origin
  // with the API and needs no CORS entry of its own.
  app.get(/^\/admin(\/.*)?$/, (_req, res) => {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-frame-options', 'DENY');
    res.send(adminPage.html());
  });

  app.use('/api/auth', authLimiter, authRoutes);
  // Password reset lives under /api/auth but carries its own tighter limiter.
  app.use('/api/auth', require('./routes/password-reset.routes').router);
  app.use('/api/admin', adminRoutes);
  app.use('/api/me', meRoutes);
  app.use('/api/captains', paymentMethods.router);
  app.use('/api/captains', captainsRoutes);
  app.use('/api/plans', plansRoutes);
  app.use('/api/subscriptions', subscriptionsRoutes);
  app.use('/api/sessions', sessionsRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/conversations', chatRoutes);
  app.use('/api/reviews', reviewsRoutes);
  app.use('/api/certificates', certificatesRoutes);
  app.use('/api', bookingsRoutes);
  app.use('/api', mealPlansRoutes);
  app.use('/api', devicesRoutes);
  app.use('/api', miscRoutes);
  app.use('/api', programsRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: `مفيش مسار ${req.method} ${req.path}` } });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    }
    if (err?.status && err?.code) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
    if (err?.code === '23505') {
      return res.status(409).json({ error: { code: 'conflict', message: 'البيانات دي موجودة قبل كده' } });
    }
    console.error('[api] unhandled error', err);
    return res.status(500).json({ error: { code: 'server_error', message: 'حصل خطأ في السيرفر' } });
  });

  return app;
}

module.exports = { createApp };
