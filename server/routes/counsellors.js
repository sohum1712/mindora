const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Counsellor = require('../models/Counsellor');
const Booking = require('../models/Booking');
const { authenticate } = require('../middleware/auth');
const { generateSlots } = require('../utils/slots');

router.use(authenticate);

const card = (c, rating) => ({
  id: String(c._id),
  name: c.fullName,
  title: c.professionalTitle || '',
  specialization: c.specialization || '',
  specializations: String(c.specialization || '').split(',').map((s) => s.trim()).filter(Boolean),
  qualifications: c.qualifications || '',
  experience: c.experience || '',
  languages: c.languages || [],
  affiliation: c.affiliation || '',
  bio: c.bio || '',
  isAvailable: c.isAvailable !== false,
  workingDays: c.workingDays,
  workStart: c.workStart,
  workEnd: c.workEnd,
  slotMinutes: c.slotMinutes,
  rating: rating?.avg ? Math.round(rating.avg * 10) / 10 : null,
  reviewCount: rating?.count || 0,
});

async function ratings(ids) {
  const rows = await Booking.aggregate([
    { $match: { counsellor: { $in: ids }, rating: { $exists: true } } },
    { $group: { _id: '$counsellor', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
}

router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const all = await Counsellor.find({ isAvailable: { $ne: false } }).select('-password').lean();
    const rmap = await ratings(all.map((c) => c._id));
    let out = all.map((c) => card(c, rmap.get(String(c._id))));
    if (q) {
      out = out.filter((c) => [c.name, c.specialization, c.title, c.languages.join(' ')].join(' ').toLowerCase().includes(q));
    }
    out.sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name));
    res.json(out);
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const c = await Counsellor.findById(req.params.id).select('-password').lean();
    if (!c) return res.status(404).json({ message: 'Counsellor not found' });
    const rmap = await ratings([c._id]);
    const reviews = await Booking.find({ counsellor: c._id, rating: { $exists: true } })
      .sort({ reviewedAt: -1 }).limit(10).select('rating review reviewedAt studentName').lean();
    res.json({
      ...card(c, rmap.get(String(c._id))),
      reviews: reviews.map((r) => ({
        rating: r.rating, review: r.review, date: r.reviewedAt,
        by: r.studentName.split(' ').map((p) => p[0]).join('.').toUpperCase() + '.',
      })),
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/:id/slots', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const c = await Counsellor.findById(req.params.id).lean();
    if (!c) return res.status(404).json({ message: 'Counsellor not found' });
    if (c.isAvailable === false) return res.json({ slots: [], message: 'This counsellor is not accepting new sessions right now.' });
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 14, 1), 30);
    const from = req.query.from ? new Date(req.query.from) : new Date();
    const slots = await generateSlots(c, Number.isNaN(from.getTime()) ? new Date() : from, days);
    res.json({ slots });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;
