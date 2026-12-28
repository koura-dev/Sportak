'use strict';

// A serverless function cannot hold a TCP pool, so the same code runs on Neon's
// HTTP driver there. Both export a pg-compatible Pool.
const useHttpDriver = String(process.env.DATABASE_HTTP || 'false').toLowerCase() === 'true';
const { Pool } = useHttpDriver ? require('@neondatabase/serverless') : require('pg');
const config = require('../config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
  max: Number(process.env.PG_POOL_MAX || 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => {
  console.error('[db] idle client error', err.message);
});

/** Run a single query. */
function query(text, params) {
  return pool.query(text, params);
}

/**
 * Run a set of statements inside one transaction.
 * The callback receives a dedicated client; throw to roll back.
 */
async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      /* connection already broken */
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, transaction };
