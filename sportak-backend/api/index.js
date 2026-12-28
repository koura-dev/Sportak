'use strict';

/**
 * Vercel entry point.
 *
 * Vercel calls this function per request; there is no long-lived process, so the
 * app runs without Socket.IO and realtime goes through Ably instead (see
 * src/lib/realtime.js). Every route file is unchanged.
 */

process.env.DATABASE_HTTP = process.env.DATABASE_HTTP || 'true';

const { createApp } = require('../src/app');

module.exports = createApp();
