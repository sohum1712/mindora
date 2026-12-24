const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Booking = require('../models/Booking');
const Counsellor = require('../models/Counsellor');
const Student = require('../models/Student');
const { authenticate, requireRole } = require('../middleware/auth');
const { generateSlots, ACTIVE } = require('../utils/slots');
const { notify } = require('../utils/users');

router.use(authenticate);

const JOIN_BEFORE_MIN = 15;
const JOIN_AFTER_MIN = 30;
const TYPES = ['Video Call', 'Voice Call', 'Chat'];
const fmt = (d) => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const endOf = (b) => new Date(b.startsAt).getTime() + (b.durationMinutes || 50) * 60000;
const canJoin = (b, now = Date.now()) =>
  b.status === 'accepted' && now >= new Date(b.startsAt).getTime() - JOIN_BEFORE_MIN * 60000 && now <= endOf(b) + JOIN_AFTER_MIN * 60000;

function view(b) {
  const o = b.toObject ? b.toObject() : b;
  return {
    id: String(o._id),
    studentId: String(o.student), counsellorId: String(o.counsellor),
    studentName: o.studentName, counsellorName: o.counsellorName,
    startsAt: o.startsAt, durationMinutes: o.durationMinutes, sessionType: o.sessionType,
    topics: o.topics, message: o.message, status: o.status,
    proposedStartsAt: o.proposedStartsAt || null, declineReason: o.declineReason,
    counsellorNotes: o.counsellorNotes, rating: o.rating ?? null, review: o.review || '',
    createdAt: o.createdAt, canJoin: canJoin(o),
    joinOpensAt: new Date(new Date(o.startsAt).getTime() - JOIN_BEFORE_MIN * 60000),
  };
}

const mine = (auth) => (auth.role === 'student' ? { student: auth.id } : { counsellor: auth.id });
const isParticipant = (b, auth) => String(auth.role === 'student' ? b.student : b.counsellor) === auth.id;

async function loadMine(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(400).json({ message: 'Invalid id' }); return null; }
  const b = await Booking.findById(req.params.id);
  if (!b || !isParticipant(b, req.auth)) { res.status(404).json({ message: 'Booking not found' }); return null; }
  return b;
}

const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); } catch (e) {
    if (e.name === 'ValidationError') return res.status(400).json({ message: Object.values(e.errors)[0]?.message || 'Invalid data' });
    console.error('[bookings]', e); res.status(500).json({ message: 'Server error' });
  }
};

// ── Create (student) ─────────────────────────────────────────────────────
router.post('/', requireRole('student'), wrap(async (req, res) => {
  const { counsellorId, startsAt, sessionType = 'Video Call', topics = [], message = '' } = req.body || {};
  if (!mongoose.isValidObjectId(counsellorId)) return res.status(400).json({ message: 'Choose a counsellor', field: 'counsellorId' });
  if (!TYPES.includes(sessionType)) return res.status(400).json({ message: 'Invalid session type', field: 'sessionType' });
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return res.status(400).json({ message: 'Choose a time slot', field: 'startsAt' });
  if (String(message).length > 1000) return res.status(400).json({ message: 'Message is too long (max 1000 characters)', field: 'message' });

  const [counsellor, student] = await Promise.all([Counsellor.findById(counsellorId), Student.findById(req.auth.id)]);
  if (!counsellor) return res.status(404).json({ message: 'Counsellor not found' });
  if (!student) return res.status(404).json({ message: 'Account not found' });
  if (counsellor.isAvailable === false) return res.status(409).json({ message: 'This counsellor is not accepting sessions right now' });

  // The slot must be one the counsellor actually offers and that is still free.
  const day = new Date(start); day.setHours(0, 0, 0, 0);
  const slots = await generateSlots(counsellor, day, 1);
  const slot = slots.find((s) => new Date(s.startsAt).getTime() === start.getTime());
  if (!slot) return res.status(400).json({ message: 'That time is outside the counsellor’s working hours', field: 'startsAt' });
  if (!slot.available) return res.status(409).json({ message: 'That slot was just taken or is too soon. Please pick another time.', field: 'startsAt' });

  const duration = slot.durationMinutes;
  const clash = await Booking.findOne({
    student: student._id, status: { $in: ACTIVE },
    startsAt: { $lt: new Date(start.getTime() + duration * 60000) },
    $expr: { $gt: [{ $add: ['$startsAt', { $multiply: ['$durationMinutes', 60000] }] }, start] },
  });
  if (clash) return res.status(409).json({ message: 'You already have a session at that time', field: 'startsAt' });

  const booking = await Booking.create({
    student: student._id, counsellor: counsellor._id,
    studentName: student.fullName, counsellorName: counsellor.fullName,
    startsAt: start, durationMinutes: duration, sessionType,
    topics: (Array.isArray(topics) ? topics : []).map((t) => String(t).trim()).filter(Boolean).slice(0, 8),
    message: String(message).trim(),
  });
  notify('counsellor', counsellor._id, {
    type: 'booking', title: 'New session request',
    body: `${student.fullName} requested ${fmt(start)}`, link: '/sessions',
  });
  res.status(201).json(view(booking));
}));

// ── List ─────────────────────────────────────────────────────────────────
router.get('/', wrap(async (req, res) => {
  const q = mine(req.auth);
  if (req.query.status && req.query.status !== 'all') q.status = String(req.query.status);
  const list = await Booking.find(q).sort({ startsAt: -1 }).limit(200);
  res.json(list.map(view));
}));

router.get('/:id', wrap(async (req, res) => {
  const b = await loadMine(req, res); if (!b) return;
  res.json(view(b));
}));

// ── Join (returns the call room if the window is open) ───────────────────
router.get('/:id/join', wrap(async (req, res) => {
  const b = await loadMine(req, res); if (!b) return;
  if (b.status !== 'accepted') return res.status(409).json({ message: 'This session is not confirmed yet' });
  if (!canJoin(b)) {
    const opens = new Date(new Date(b.startsAt).getTime() - JOIN_BEFORE_MIN * 60000);
    return res.status(409).json({
      message: Date.now() < opens.getTime() ? `You can join from ${fmt(opens)}` : 'This session has ended',
      joinOpensAt: opens,
    });
  }
  res.json({
    room: `mindora-${b.roomId}`,
    sessionType: b.sessionType,
    displayName: req.auth.role === 'student' ? b.studentName : b.counsellorName,
    with: req.auth.role === 'student' ? b.counsellorName : b.studentName,
    endsAt: new Date(endOf(b)),
  });
}));

// ── Actions ──────────────────────────────────────────────────────────────
router.patch('/:id', wrap(async (req, res) => {
  const b = await loadMine(req, res); if (!b) return;
  const { action } = req.body || {};
  const role = req.auth.role;
  const other = role === 'student' ? ['counsellor', b.counsellor] : ['student', b.student];
  const who = role === 'student' ? b.studentName : b.counsellorName;
  const requireStatus = (...s) => { if (!s.includes(b.status)) { res.status(409).json({ message: `This booking is already ${b.status}` }); return false; } return true; };

  switch (action) {
    case 'accept': {
      if (role !== 'counsellor') return res.status(403).json({ message: 'Only the counsellor can accept' });
      if (!requireStatus('pending')) return;
      if (endOf(b) < Date.now()) return res.status(409).json({ message: 'That time has already passed' });
      b.status = 'accepted'; b.proposedStartsAt = undefined;
      await b.save();
      notify(...other, { type: 'booking', title: 'Session confirmed', body: `${who} confirmed ${fmt(b.startsAt)}`, link: '/student/sessions' });
      break;
    }
    case 'decline': {
      if (role !== 'counsellor') return res.status(403).json({ message: 'Only the counsellor can decline' });
      if (!requireStatus('pending')) return;
      b.status = 'declined'; b.declineReason = String(req.body.reason || '').slice(0, 500);
      await b.save();
      notify(...other, { type: 'booking', title: 'Session declined', body: `${who} couldn’t take ${fmt(b.startsAt)}${b.declineReason ? ': ' + b.declineReason : ''}`, link: '/student/sessions' });
      break;
    }
    case 'propose': {
      if (role !== 'counsellor') return res.status(403).json({ message: 'Only the counsellor can propose a new time' });
      if (!requireStatus('pending')) return;
      const t = new Date(req.body.startsAt);
      if (Number.isNaN(t.getTime()) || t.getTime() < Date.now() + 30 * 60000) return res.status(400).json({ message: 'Choose a future time', field: 'startsAt' });
      const c = await Counsellor.findById(b.counsellor);
      const day = new Date(t); day.setHours(0, 0, 0, 0);
      const slot = (await generateSlots(c, day, 1)).find((s) => new Date(s.startsAt).getTime() === t.getTime());
      if (!slot || !slot.available) return res.status(409).json({ message: 'That time isn’t available. Pick one of your free slots.', field: 'startsAt' });
      b.proposedStartsAt = t; await b.save();
      notify(...other, { type: 'booking', title: 'New time proposed', body: `${who} proposed ${fmt(t)}`, link: '/student/sessions' });
      break;
    }
    case 'accept-proposal': {
      if (role !== 'student') return res.status(403).json({ message: 'Only the student can accept a proposal' });
      if (!requireStatus('pending')) return;
      if (!b.proposedStartsAt) return res.status(409).json({ message: 'There is no proposed time' });
      b.startsAt = b.proposedStartsAt; b.proposedStartsAt = undefined; b.status = 'accepted';
      await b.save();
      notify(...other, { type: 'booking', title: 'New time accepted', body: `${who} accepted ${fmt(b.startsAt)}`, link: '/sessions' });
      break;
    }
    case 'decline-proposal': {
      if (role !== 'student') return res.status(403).json({ message: 'Only the student can decline a proposal' });
      if (!requireStatus('pending')) return;
      b.proposedStartsAt = undefined; b.status = 'cancelled'; await b.save();
      notify(...other, { type: 'booking', title: 'Proposed time declined', body: `${who} cancelled the request`, link: '/sessions' });
      break;
    }
    case 'cancel': {
      if (!requireStatus('pending', 'accepted')) return;
      if (endOf(b) < Date.now()) return res.status(409).json({ message: 'This session has already ended' });
      b.status = 'cancelled'; b.proposedStartsAt = undefined; await b.save();
      notify(...other, { type: 'booking', title: 'Session cancelled', body: `${who} cancelled ${fmt(b.startsAt)}`, link: role === 'student' ? '/sessions' : '/student/sessions' });
      break;
    }
    case 'complete': {
      if (role !== 'counsellor') return res.status(403).json({ message: 'Only the counsellor can mark a session complete' });
      if (!requireStatus('accepted')) return;
      if (new Date(b.startsAt).getTime() > Date.now()) return res.status(409).json({ message: 'You can complete a session once it has started' });
      b.status = 'completed'; await b.save();
      notify(...other, { type: 'booking', title: 'How was your session?', body: `Rate your session with ${who}`, link: '/student/sessions' });
      break;
    }
    default:
      return res.status(400).json({ message: 'Unknown action' });
  }
  res.json(view(b));
}));

router.patch('/:id/notes', requireRole('counsellor'), wrap(async (req, res) => {
  const b = await loadMine(req, res); if (!b) return;
  const notes = String(req.body?.notes ?? '');
  if (notes.length > 4000) return res.status(400).json({ message: 'Notes are too long (max 4000 characters)' });
  b.counsellorNotes = notes.trim(); await b.save();
  res.json(view(b));
}));

router.post('/:id/review', requireRole('student'), wrap(async (req, res) => {
  const b = await loadMine(req, res); if (!b) return;
  if (b.status !== 'completed') return res.status(409).json({ message: 'You can review a session after it is completed' });
  if (b.rating) return res.status(409).json({ message: 'You already reviewed this session' });
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5', field: 'rating' });
  const review = String(req.body?.review || '').trim();
  if (review.length > 1000) return res.status(400).json({ message: 'Review is too long (max 1000 characters)', field: 'review' });
  b.rating = rating; b.review = review; b.reviewedAt = new Date(); await b.save();
  notify('counsellor', b.counsellor, { type: 'review', title: 'New review', body: `${b.studentName} rated you ${rating}/5`, link: '/dashboard' });
  res.json(view(b));
}));

module.exports = router;
