const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const Counsellor = require('../models/Counsellor');
const Student = require('../models/Student');
const { verifyPassword } = require('../utils/password');
const { generateToken } = require('../middleware/auth');

const MODELS = { student: Student, counsellor: Counsellor };

// Brute-force protection: 10 attempts per 15 minutes per IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true, // only failed attempts count toward the limit
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
});
router.use(loginLimiter);

async function login(userType, req, res) {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await MODELS[userType].findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await verifyPassword(user, password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { password: _pw, ...userData } = user.toObject();
    res.status(200).json({
      message: `${userType[0].toUpperCase()}${userType.slice(1)} login successful`,
      user: userData,
      userType,
      token: generateToken(user._id, userType),
    });
  } catch (error) {
    console.error(`Error during ${userType} login:`, error);
    res.status(500).json({ message: 'Server error during login' });
  }
}

router.post('/student', (req, res) => login('student', req, res));
router.post('/counsellor', (req, res) => login('counsellor', req, res));

// Unified login endpoint
router.post('/', (req, res) => {
  const userType = req.body?.userType;
  if (!Object.hasOwn(MODELS, userType || '')) {
    return res.status(400).json({ message: 'Email, password, and valid user type are required' });
  }
  return login(userType, req, res);
});

module.exports = router;
