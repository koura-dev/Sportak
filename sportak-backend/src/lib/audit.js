'use strict';

const { query } = require('../db/pool');

/**
 * Writes one audit row for a staff action. Audit failures are logged but never
 * break the action itself: a dashboard write that succeeded must not turn into a
 * 500 because the log insert hiccuped.
 */
async function recordAudit(req, { action, entity = '', entityId = '', summary = '', details = null }) {
  const admin = req.admin || {};
  try {
    await query(
      `INSERT INTO admin_audit_log (admin_id, admin_name, admin_role, action, entity, entity_id, summary, details, ip, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        admin.id || null,
        admin.name || 'system',
        admin.role?.key || '',
        action,
        entity,
        String(entityId || ''),
        summary,
        details ? JSON.stringify(details) : null,
        (req.ip || '').slice(0, 60),
        String(req.headers['user-agent'] || '').slice(0, 200),
      ]
    );
  } catch (err) {
    console.error('[audit] failed to write log:', err.message);
  }
}

module.exports = { recordAudit };
