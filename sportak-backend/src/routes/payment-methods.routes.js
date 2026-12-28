'use strict';

/**
 * Captain payment details.
 *
 * A captain publishes the manual-transfer methods they accept, each with their
 * own wallet number or InstaPay handle. Money never goes to a platform account.
 * Only the captain can edit them, and only a trainee who is paying or already
 * subscribed to that captain can read them.
 */

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireRole } = require('../auth/middleware');
const { asyncHandler, assertUuid } = require('../lib/http');
const { badRequest, forbidden, notFound } = require('../lib/errors');

const router = express.Router();

const METHODS = ['vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay'];

/** 01x xxxx xxxx, after stripping spaces, dashes and a +20 prefix. */
function normaliseWallet(value) {
  const raw = String(value ?? '').replace(/[\s\-()]/g, '');
  const digits = raw.startsWith('+20') ? `0${raw.slice(3)}` : raw.startsWith('0020') ? `0${raw.slice(4)}` : raw;
  if (!/^01[0125]\d{8}$/.test(digits)) return null;
  return digits;
}

/** InstaPay accepts a wallet number or a handle like name@instapay. */
function normaliseInstapay(value) {
  const raw = String(value ?? '').trim();
  const wallet = normaliseWallet(raw);
  if (wallet) return wallet;
  if (/^[A-Za-z0-9._-]{3,}@[A-Za-z]{3,}$/.test(raw)) return raw.toLowerCase();
  return null;
}

const normalise = (method, value) => (method === 'instapay' ? normaliseInstapay(value) : normaliseWallet(value));

/** GET /api/captains/me/payment-methods — the captain's own methods. */
router.get(
  '/me/payment-methods',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT method, account_number, updated_at FROM captain_payment_methods
        WHERE captain_id = $1 ORDER BY method`,
      [req.user.id]
    );
    res.json({
      methods: rows.map((r) => ({ method: r.method, accountNumber: r.account_number, updatedAt: r.updated_at })),
      supported: METHODS,
    });
  })
);

/** PUT /api/captains/me/payment-methods — replace the captain's set. */
router.put(
  '/me/payment-methods',
  requireAuth,
  requireRole('captain'),
  asyncHandler(async (req, res) => {
    const input = Array.isArray(req.body?.methods) ? req.body.methods : null;
    if (!input) throw badRequest('ابعت قايمة طرق الدفع');

    const cleaned = [];
    for (const item of input) {
      const method = String(item?.method ?? '');
      if (!METHODS.includes(method)) throw badRequest('طريقة دفع غير معروفة');
      const number = normalise(method, item?.accountNumber);
      if (!number) {
        throw badRequest(
          method === 'instapay'
            ? 'حساب إنستاباي لازم يكون رقم موبايل مصري أو حساب زي name@instapay'
            : 'رقم المحفظة لازم يكون رقم موبايل مصري زي 01012345678'
        );
      }
      cleaned.push([method, number]);
    }

    await query('DELETE FROM captain_payment_methods WHERE captain_id = $1', [req.user.id]);
    for (const [method, number] of cleaned) {
      await query(
        `INSERT INTO captain_payment_methods (captain_id, method, account_number)
         VALUES ($1, $2, $3)`,
        [req.user.id, method, number]
      );
    }

    res.json({ methods: cleaned.map(([method, accountNumber]) => ({ method, accountNumber })) });
  })
);

/** GET /api/captains/:id/payment-methods — for a trainee who is paying or subscribed. */
router.get(
  '/:id/payment-methods',
  requireAuth,
  asyncHandler(async (req, res) => {
    const captainId = assertUuid(req.params.id, 'معرّف الكابتن');

    if (req.user.id !== captainId) {
      if (req.user.role !== 'trainee') throw forbidden('مش مسموح');

      // Visible to a trainee who is already paying or subscribed, and to one who
      // is at checkout for a plan of this captain (the transfer needs the number
      // before the request can be created).
      const subscribed = await query(
        `SELECT 1 FROM subscriptions
          WHERE trainee_id = $1 AND captain_id = $2 AND status IN ('pending', 'active')
          LIMIT 1`,
        [req.user.id, captainId]
      );
      let atCheckout = false;
      if (!subscribed.rows[0] && req.query.planId) {
        const plan = await query(
          `SELECT 1 FROM plans WHERE id = $1 AND captain_id = $2 AND active LIMIT 1`,
          [String(req.query.planId), captainId]
        );
        atCheckout = Boolean(plan.rows[0]);
      }
      if (!subscribed.rows[0] && !atCheckout) {
        throw forbidden('طرق الدفع بتظهر بعد ما تبدأ الدفع مع الكابتن');
      }
    }

    const captain = await query('SELECT id FROM users WHERE id = $1 AND role = $2', [captainId, 'captain']);
    if (!captain.rows[0]) throw notFound('الكابتن مش موجود');

    const { rows } = await query(
      `SELECT method, account_number FROM captain_payment_methods WHERE captain_id = $1 ORDER BY method`,
      [captainId]
    );
    res.json({ methods: rows.map((r) => ({ method: r.method, accountNumber: r.account_number })) });
  })
);

module.exports = { router, normalise, normaliseWallet, normaliseInstapay, METHODS };
