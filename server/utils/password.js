const bcrypt = require('bcryptjs');

const BCRYPT_RE = /^\$2[aby]\$\d{2}\$/;
const isHashed = (v) => typeof v === 'string' && BCRYPT_RE.test(v);

const hashPassword = (plain) => bcrypt.hash(plain, 12);

/**
 * Verify a password. Accounts created before hashing was introduced still hold
 * plaintext; on a successful match they are upgraded to a bcrypt hash.
 */
async function verifyPassword(doc, candidate) {
  if (typeof candidate !== 'string' || !doc?.password) return false;
  if (isHashed(doc.password)) return bcrypt.compare(candidate, doc.password);
  if (doc.password !== candidate) return false;
  doc.password = await hashPassword(candidate);
  await doc.save().catch((e) => console.error('[Auth] legacy password upgrade failed:', e.message));
  return true;
}

module.exports = { hashPassword, verifyPassword, isHashed };
