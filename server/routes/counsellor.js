const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Counsellor = require('../models/Counsellor');
const Booking = require('../models/Booking');
const { authenticate, requireSelf } = require('../middleware/auth');

router.use(authenticate);

const validId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(400).json({ message: 'Invalid id' });

// Public-ish profile (any logged-in user) — used by profile cards
router.get('/profile/:id', validId, async (req, res) => {
  try {
    const c = await Counsellor.findById(req.params.id).select('-password').lean();
    if (!c) return res.status(404).json({ message: 'Counsellor not found' });
    res.json({
      fullName: c.fullName, email: c.email, profilePicture: c.profilePicture || null,
      specialization: c.specialization, qualifications: c.qualifications, experience: c.experience,
      isAvailable: c.isAvailable !== false, phone: c.phone, department: c.department,
      languages: c.languages, bio: c.bio,
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

// Real statistics computed from bookings
router.get('/stats/:id', validId, requireSelf(), async (req, res) => {
  try {
    const id = new mongoose.Types.ObjectId(req.params.id);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const [completed, rating, activeDays, pending, upcoming] = await Promise.all([
      Booking.find({ counsellor: id, status: 'completed' }).select('startsAt durationMinutes').lean(),
      Booking.aggregate([{ $match: { counsellor: id, rating: { $exists: true } } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]),
      Booking.distinct('startsAt', { counsellor: id, status: 'completed' }),
      Booking.countDocuments({ counsellor: id, status: 'pending' }),
      Booking.countDocuments({ counsellor: id, status: 'accepted', startsAt: { $gte: now } }),
    ]);
    const mins = completed.reduce((s, b) => s + (b.durationMinutes || 0), 0);
    res.json({
      totalSessions: completed.length,
      weekSessions: completed.filter((b) => new Date(b.startsAt) >= weekAgo).length,
      averageRating: rating[0] ? Math.round(rating[0].avg * 10) / 10 : 0,
      reviewCount: rating[0]?.n || 0,
      averageDuration: completed.length ? Math.round(mins / completed.length) : 0,
      activeDays: new Set(activeDays.map((d) => new Date(d).toISOString().slice(0, 10))).size,
      pendingRequests: pending,
      upcomingSessions: upcoming,
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

// Real reviews as testimonials
router.get('/testimonials/:id', validId, requireSelf(), async (req, res) => {
  try {
    const rows = await Booking.find({ counsellor: req.params.id, rating: { $exists: true } })
      .sort({ reviewedAt: -1 }).limit(10).select('rating review reviewedAt studentName').lean();
    res.json(rows.map((r) => ({
      id: String(r._id),
      clientInitials: r.studentName.split(' ').filter(Boolean).map((p) => p[0].toUpperCase()).join('.') + '.',
      feedback: r.review || 'Rated this session.',
      date: new Date(r.reviewedAt).toISOString().slice(0, 10),
      rating: r.rating,
    })));
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

// Recent completed sessions
router.get('/sessions/:id', validId, requireSelf(), async (req, res) => {
  try {
    const rows = await Booking.find({ counsellor: req.params.id, status: 'completed' })
      .sort({ startsAt: -1 }).limit(8).lean();
    res.json(rows.map((b) => ({
      id: String(b._id),
      date: new Date(b.startsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      duration: b.durationMinutes,
      mood: b.rating ? (b.rating >= 4 ? 'Improved' : b.rating === 3 ? 'Stable' : 'Needs follow-up') : 'Completed',
      topics: b.topics?.length ? b.topics : ['General support'],
      student: b.studentName,
    })));
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;
