'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid } = require('../lib/http');
const { badRequest, notFound, forbidden } = require('../lib/errors');
const { notify } = require('../lib/notify');

const router = express.Router();

/** Certificates carry a base64 file, so this router takes a bigger JSON body. */
const bigJson = express.json({ limit: '4mb' });

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function serialize(row) {
  return {
    id: row.id,
    captainId: row.captain_id,
    title: row.title,
    status: row.status,
    reviewNote: row.review_note || '',
    hasFile: Boolean(row.file_data),
    fileName: row.file_name || null,
    mimeType: row.file_mime || null,
    fileUrl: row.file_data ? `/api/certificates/${row.id}/file` : row.file_url || '',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
  };
}

/** GET /api/certificates/mine — a captain's own certificates with their review state. */
router.get(
  '/mine',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'SELECT * FROM captain_certificates WHERE captain_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ certificates: rows.map(serialize) });
  })
);

/** POST /api/certificates — a captain uploads a certificate for review. */
router.post(
  '/',
  requireAuth,
  requireRole('captain'),
  bigJson,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    if (!title || title.length > 160) throw badRequest('اسم الشهادة مطلوب (أقل من 160 حرف)');

    const mime = String(body.mimeType || '').toLowerCase();
    if (!ALLOWED_MIME.includes(mime)) throw badRequest('الملف لازم يكون صورة JPG/PNG/WebP أو PDF');

    const base64 = String(body.dataBase64 || '');
    if (!base64) throw badRequest('الملف مطلوب');

    let buffer;
    try {
      buffer = Buffer.from(base64, 'base64');
    } catch {
      throw badRequest('الملف مش مقروء');
    }
    if (!buffer.length) throw badRequest('الملف فاضي');
    if (buffer.length > MAX_BYTES) throw badRequest('حجم الملف أكبر من 3 ميجا');

    const fileName = String(body.fileName || 'certificate').slice(0, 160);

    const { rows } = await query(
      `INSERT INTO captain_certificates (captain_id, title, status, file_data, file_mime, file_name)
       VALUES ($1, $2, 'pending', $3, $4, $5) RETURNING *`,
      [req.user.id, title, buffer, mime, fileName]
    );

    // Telling the reviewers is best effort: it must never fail the captain's upload.
    try {
      await query(
        `INSERT INTO notifications (user_id, title, body, type)
         SELECT id, 'شهادة في انتظار المراجعة', $1, 'info' FROM users WHERE role = 'admin'`,
        [`الكابتن رفع شهادة: ${title}`]
      );
    } catch (err) {
      console.error('[certificates] admin notification failed:', err.message);
    }

    res.status(201).json({ certificate: serialize(rows[0]) });
  })
);

/** GET /api/certificates/pending — the review queue (admin only). */
router.get(
  '/pending',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT c.*, u.name AS captain_name, u.phone AS captain_phone
         FROM captain_certificates c
         JOIN users u ON u.id = c.captain_id
        WHERE c.status = 'pending'
        ORDER BY c.created_at ASC`
    );
    res.json({ certificates: rows.map((r) => ({ ...serialize(r), captainName: r.captain_name, captainPhone: r.captain_phone })) });
  })
);

/** POST /api/certificates/:id/review — approve or reject (admin only). */
router.post(
  '/:id/review',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الشهادة');
    const status = String(req.body?.status || '');
    if (!['approved', 'rejected'].includes(status)) throw badRequest('الحالة لازم تكون approved أو rejected');
    const note = String(req.body?.note || '').slice(0, 500);

    const { rows } = await query('SELECT * FROM captain_certificates WHERE id = $1', [req.params.id]);
    const certificate = rows[0];
    if (!certificate) throw notFound('الشهادة مش موجودة');

    const updated = await query(
      `UPDATE captain_certificates
          SET status = $2, review_note = $3, reviewed_by = $4, reviewed_at = now()
        WHERE id = $1 RETURNING *`,
      [certificate.id, status, note, req.user.id]
    );

    await notify(certificate.captain_id, {
      title: status === 'approved' ? 'شهادتك اتقبلت' : 'شهادتك اترفضت',
      body: note || (status === 'approved' ? 'الشهادة ظهرت في بروفايلك' : 'راجع الشهادة وارفعها تاني'),
      type: 'info',
      data: { screen: 'Certificates', id: certificate.id },
    });

    res.json({ certificate: serialize(updated.rows[0]) });
  })
);

/** GET /api/certificates/:id/file — the file itself, for its owner, an admin, or anyone once approved. */
router.get(
  '/:id/file',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الشهادة');
    const { rows } = await query('SELECT * FROM captain_certificates WHERE id = $1', [req.params.id]);
    const certificate = rows[0];
    if (!certificate) throw notFound('الشهادة مش موجودة');
    if (!certificate.file_data) throw notFound('مفيش ملف مرفوع');

    const isOwner = certificate.captain_id === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin && certificate.status !== 'approved') throw forbidden();

    res.setHeader('content-type', certificate.file_mime || 'application/octet-stream');
    res.setHeader('cache-control', 'private, max-age=300');
    res.send(certificate.file_data);
  })
);

/** DELETE /api/certificates/:id — a captain removes their own certificate. */
router.delete(
  '/:id',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    assertUuid(req.params.id, 'معرّف الشهادة');
    const { rows } = await query('SELECT * FROM captain_certificates WHERE id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('الشهادة مش موجودة');
    if (rows[0].captain_id !== req.user.id) throw forbidden('الشهادة دي مش بتاعتك');
    await query('DELETE FROM captain_certificates WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  })
);

module.exports = router;
module.exports.serializeCertificate = serialize;
