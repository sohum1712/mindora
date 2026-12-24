const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const Counsellor = require('../models/Counsellor');
const Student = require('../models/Student');
const { generateToken } = require('../middleware/auth');

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many sign-up attempts. Please try again later.' },
});
router.use(signupLimiter);

const asList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean);
const str = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

class ValidationFailure extends Error {
  constructor(field, message) { super(message); this.field = field; }
}
const fail = (field, message) => { throw new ValidationFailure(field, message); };

const GENDERS = ['', 'male', 'female', 'other', 'prefer-not-to-say'];
const YEARS = ['1st-year', '2nd-year', '3rd-year', '4th-year', 'final-year', 'postgraduate', 'other'];

function validateCommon(b) {
  if (str(b.fullName).length < 2) fail('fullName', 'Full name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str(b.email))) fail('email', 'A valid email is required');
  const pw = typeof b.password === 'string' ? b.password : '';
  if (pw.length < 8 || !/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) {
    fail('password', 'Password must be at least 8 characters and include a letter and a number');
  }
  if (str(b.phone) && !/^[+()\d\s-]{7,18}$/.test(str(b.phone))) fail('phone', 'Enter a valid phone number');
  if (!GENDERS.includes(str(b.gender))) fail('gender', 'Invalid gender value');
  if (b.consent !== true) fail('consent', 'You must accept the privacy policy to register');
}

function respond(res, doc, userType, label) {
  const { password: _pw, ...data } = doc.toObject();
  res.status(201).json({
    message: `${label} registered successfully`,
    user: data,
    userType,
    token: generateToken(doc._id, userType),
  });
}

function handleError(res, error, label) {
  if (error instanceof ValidationFailure) return res.status(400).json({ message: error.message, field: error.field });
  if (error.code === 11000) return res.status(400).json({ message: `${label} with this email already exists`, field: 'email' });
  if (error.name === 'ValidationError') {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ message: first?.message || 'Invalid data', field: first?.path });
  }
  console.error(`Error registering ${label.toLowerCase()}:`, error);
  return res.status(500).json({ message: `Server error during ${label.toLowerCase()} registration` });
}

// Counsellor signup
router.post('/counsellor', async (req, res) => {
  try {
    const b = req.body || {};
    validateCommon(b);
    if (!str(b.professionalTitle)) fail('professionalTitle', 'Professional role is required');
    if (str(b.qualifications).length < 2) fail('qualifications', 'Qualifications are required');
    const years = Number(b.yearsOfExperience);
    if (b.yearsOfExperience === '' || b.yearsOfExperience == null || !Number.isFinite(years) || years < 0 || years > 60) {
      fail('yearsOfExperience', 'Years of experience must be a number between 0 and 60');
    }
    const specializations = asList(b.specializations);
    const languages = asList(b.languages);
    if (!specializations.length) fail('specializations', 'Add at least one specialization');
    if (!languages.length) fail('languages', 'Add at least one language');

    const email = str(b.email).toLowerCase();
    if (await Counsellor.findOne({ email })) {
      return res.status(400).json({ message: 'Counsellor with this email already exists', field: 'email' });
    }

    const counsellor = await Counsellor.create({
      fullName: str(b.fullName),
      email,
      password: b.password,
      phone: str(b.phone),
      gender: str(b.gender),
      professionalTitle: str(b.professionalTitle),
      qualifications: str(b.qualifications),
      yearsOfExperience: String(years),
      experience: `${years}+ years experience`,
      specialization: specializations.join(', '),
      languages,
      affiliation: str(b.affiliation),
      availability: str(b.availability),
      consent: true,
    });
    respond(res, counsellor, 'counsellor', 'Counsellor');
  } catch (error) {
    handleError(res, error, 'Counsellor');
  }
});

// Student signup
router.post('/student', async (req, res) => {
  try {
    const b = req.body || {};
    validateCommon(b);
    if (!str(b.university)) fail('university', 'University is required');
    if (!str(b.department)) fail('department', 'Department is required');
    if (!YEARS.includes(str(b.yearOfStudy))) fail('yearOfStudy', 'Select a valid year of study');
    if (!str(b.preferredLanguage)) fail('preferredLanguage', 'Preferred language is required');
    if (b.dateOfBirth) {
      const d = new Date(b.dateOfBirth);
      if (Number.isNaN(d.getTime()) || d > new Date()) fail('dateOfBirth', 'Enter a valid date of birth');
    }

    const email = str(b.email).toLowerCase();
    if (await Student.findOne({ email })) {
      return res.status(400).json({ message: 'Student with this email already exists', field: 'email' });
    }

    const student = await Student.create({
      fullName: str(b.fullName),
      email,
      password: b.password,
      phone: str(b.phone),
      gender: str(b.gender),
      dateOfBirth: b.dateOfBirth || undefined,
      university: str(b.university),
      department: str(b.department),
      yearOfStudy: str(b.yearOfStudy),
      preferredLanguage: str(b.preferredLanguage),
      consent: true,
    });
    respond(res, student, 'student', 'Student');
  } catch (error) {
    handleError(res, error, 'Student');
  }
});

module.exports = router;
