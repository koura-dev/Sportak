'use strict';

const bcrypt = require('bcryptjs');

const ROUNDS = 10;
const MIN_LENGTH = 8;

function hashPassword(plain) {
  return bcrypt.hash(plain, ROUNDS);
}

function verifyPassword(plain, hash) {
  if (!hash) return Promise.resolve(false);
  return bcrypt.compare(plain, hash);
}

/** Returns an error message in Arabic when the password is too weak. */
function passwordProblem(plain) {
  if (typeof plain !== 'string' || plain.length < MIN_LENGTH) {
    return `كلمة السر لازم ${MIN_LENGTH} حروف على الأقل`;
  }
  if (plain.length > 72) {
    return 'كلمة السر طويلة جدًا';
  }
  return null;
}

module.exports = { hashPassword, verifyPassword, passwordProblem, MIN_LENGTH };
