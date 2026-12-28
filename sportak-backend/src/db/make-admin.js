'use strict';

/**
 * Promotes an existing account to admin so it can review certificates.
 *   npm run make-admin -- 01123456789
 */
const { query, pool } = require('./pool');

async function main() {
  const phone = process.argv[2];
  if (!phone) {
    console.error('usage: npm run make-admin -- <phone>');
    process.exit(1);
  }
  const normalised = phone.startsWith('+') ? phone : `+20${phone.replace(/^0/, '')}`;
  const { rows } = await query('UPDATE users SET role = $2 WHERE phone = $1 RETURNING id, name, phone', [normalised, 'admin']);
  if (!rows[0]) {
    console.error('no user with that phone');
    process.exit(1);
  }
  console.log('admin:', rows[0].name, rows[0].phone);
  await pool.end();
}

main().catch(async (err) => {
  console.error('failed:', err.message);
  process.exit(1);
});
