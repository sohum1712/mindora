const jwt = require('jsonwebtoken');
const config = require('../config');

const ROLES = ['student', 'counsellor'];

const generateToken = (id, role) =>
  jwt.sign({ id: String(id), role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const readToken = (req) => {
  const header = req.header('Authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

/** Requires a valid JWT. Sets req.auth = { id, role }. */
const authenticate = (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ message: 'Authentication required.' });
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (!ROLES.includes(decoded.role)) throw new Error('bad role');
    req.auth = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid token.';
    res.status(401).json({ message });
  }
};

/** Use after authenticate. Restricts a route to the given roles. */
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.auth?.role) ? next() : res.status(403).json({ message: 'Forbidden.' });

/** Use after authenticate. Only the account owner (req.params[param]) may proceed. */
const requireSelf = (param = 'id') => (req, res, next) =>
  req.auth?.id === req.params[param] ? next() : res.status(403).json({ message: 'Forbidden.' });

module.exports = { authenticate, requireRole, requireSelf, generateToken };
