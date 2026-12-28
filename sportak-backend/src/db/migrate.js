'use strict';

/**
 * Applies every .sql file in src/db/migrations in filename order, once each.
 * Each file runs inside its own transaction; a failure rolls that file back
 * and stops the run so a half-migrated database is never left behind.
 *
 *   npm run migrate
 */

const fs = require('fs');
const path = require('path');
const { pool, transaction } = require('./pool');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function appliedVersions() {
  const { rows } = await pool.query('SELECT version FROM schema_migrations');
  return new Set(rows.map((r) => r.version));
}

async function migrate({ silent = false } = {}) {
  await ensureMigrationsTable();
  const done = await appliedVersions();
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const ran = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    await transaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
    });
    ran.push(file);
    if (!silent) console.log(`[migrate] applied ${file}`);
  }

  if (!silent) {
    console.log(
      ran.length ? `[migrate] done — ${ran.length} file(s) applied` : '[migrate] nothing to do, schema is up to date'
    );
  }
  return ran;
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((err) => {
      console.error('[migrate] failed:', err.message);
      process.exit(1);
    });
}

module.exports = { migrate };
