'use strict';

/** Wrap an async route so a rejected promise reaches the error middleware. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Parse a positive integer query/body value with a default. */
function toInt(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

/** Read a required string field, trimmed. */
function str(body, field, { required = true, max = 5000, label } = {}) {
  const raw = body?.[field];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) {
    if (required) {
      const err = new Error(`الحقل «${label || field}» مطلوب`);
      err.status = 400;
      err.code = 'validation_error';
      throw err;
    }
    return null;
  }
  if (value.length > max) {
    const err = new Error(`الحقل «${label || field}» أطول من المسموح`);
    err.status = 400;
    err.code = 'validation_error';
    throw err;
  }
  return value;
}

/** Normalise an Egyptian phone number to digits only, keeping the leading 0. */
function normalisePhone(input) {
  if (typeof input !== 'string') return null;
  let digits = input.replace(/[^\d+]/g, '');
  if (digits.startsWith('+20')) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith('0020')) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith('20') && digits.length === 12) digits = `0${digits.slice(2)}`;
  digits = digits.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

function normaliseEmail(input) {
  if (typeof input !== 'string') return null;
  const email = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (value) => typeof value === 'string' && UUID_RE.test(value);

function assertUuid(value, label = 'المعرّف') {
  if (!isUuid(value)) {
    const err = new Error(`${label} غير صالح`);
    err.status = 400;
    err.code = 'validation_error';
    throw err;
  }
  return value;
}

module.exports = { asyncHandler, toInt, str, normalisePhone, normaliseEmail, isUuid, assertUuid };
