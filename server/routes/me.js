const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { modelFor, keyOf, loadAuthUser, privateProfile } = require('../utils/users');
const { hashPassword } = require('../utils/password');
const UserData = require('../models/UserData');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

router.use(authenticate);

const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);
const list = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [])
  .map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
const bool = (v) => (typeof v === 'boolean' ? v : undefined);
const GENDERS = ['', 'male', 'female', 'other', 'prefer-not-to-say'];
const YEARS = ['1st-year', '2nd-year', '3rd-year', '4th-year', 'final-year', 'postgraduate', 'other'];
const DATA_KEYS = new Set(['journal', 'habits', 'gratitudes', 'moods', 'activity']);

class Bad extends Error { constructor(field, msg) { super(msg); this.field = field; } }
const bad = (f, m) => { throw new Bad(f, m); };
const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); } catch (e) {
    if (e instanceof Bad) return res.status(400).json({ message: e.message, field: e.field });
    if (e.name === 'ValidationError') return res.status(400).json({ message: Object.values(e.errors)[0]?.message || 'Invalid data' });
    console.error('[me]', e);
    res.status(500).json({ message: 'Server error' });
  }
};

const pick = (obj, key, val) => { if (val !== undefined) obj[key] = val; };

// ── Profile ──────────────────────────────────────────────────────────────
router.get('/', wrap(async (req, res) => {
  const user = await loadAuthUser(req.auth);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json(privateProfile(user, req.auth.role));
}));

router.put('/', wrap(async (req, res) => {
  const user = await loadAuthUser(req.auth);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  const b = req.body || {};
  const set = {};

  if (b.fullName !== undefined) {
    const n = str(b.fullName, 80);
    if (!n || n.length < 2) bad('fullName', 'Name must be at least 2 characters');
    set.fullName = n;
  }
  if (b.phone !== undefined) {
    const p = str(b.phone, 20);
    if (p && !/^[+()\d\s-]{7,18}$/.test(p)) bad('phone', 'Enter a valid phone number');
    set.phone = p;
  }
  pick(set, 'bio', b.bio !== undefined ? str(b.bio, 500) : undefined);
  pick(set, 'location', b.location !== undefined ? str(b.location, 120) : undefined);
  if (b.website !== undefined) {
    const w = str(b.website, 200);
    if (w && !/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(w)) bad('website', 'Enter a valid website address');
    set.website = w;
  }
  if (b.gender !== undefined) {
    if (!GENDERS.includes(b.gender)) bad('gender', 'Invalid gender');
    set.gender = b.gender;
  }

  if (req.auth.role === 'student') {
    if (b.university !== undefined) { const v = str(b.university, 120); if (!v) bad('university', 'University is required'); set.university = v; }
    if (b.department !== undefined) { const v = str(b.department, 120); if (!v) bad('department', 'Department is required'); set.department = v; }
    if (b.yearOfStudy !== undefined) { if (!YEARS.includes(b.yearOfStudy)) bad('yearOfStudy', 'Invalid year of study'); set.yearOfStudy = b.yearOfStudy; }
    if (b.preferredLanguage !== undefined) { const v = str(b.preferredLanguage, 40); if (!v) bad('preferredLanguage', 'Language is required'); set.preferredLanguage = v; }
  } else {
    if (b.professionalTitle !== undefined) set.professionalTitle = str(b.professionalTitle, 60);
    if (b.qualifications !== undefined) { const v = str(b.qualifications, 300); if (!v) bad('qualifications', 'Qualifications are required'); set.qualifications = v; }
    if (b.experience !== undefined) set.experience = str(b.experience, 80);
    if (b.specialization !== undefined) { const v = str(b.specialization, 300); if (!v) bad('specialization', 'Add at least one specialization'); set.specialization = v; }
    if (b.languages !== undefined) { const v = list(b.languages); if (!v.length) bad('languages', 'Add at least one language'); set.languages = v; }
    if (b.affiliation !== undefined) set.affiliation = str(b.affiliation, 120);
    if (b.availability !== undefined) set.availability = str(b.availability, 200);
    if (b.department !== undefined) set.department = str(b.department, 120);
    const av = bool(b.isAvailable); if (av !== undefined) set.isAvailable = av;
    if (b.workingDays !== undefined) {
      const d = [...new Set((Array.isArray(b.workingDays) ? b.workingDays : []).map(Number))].filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
      if (!d.length) bad('workingDays', 'Choose at least one working day');
      set.workingDays = d.sort();
    }
    const ws = b.workStart !== undefined ? Number(b.workStart) : user.workStart;
    const we = b.workEnd !== undefined ? Number(b.workEnd) : user.workEnd;
    if (b.workStart !== undefined || b.workEnd !== undefined) {
      if (!Number.isInteger(ws) || !Number.isInteger(we) || ws < 0 || we > 24 || we <= ws) bad('workEnd', 'Working hours must end after they start');
      set.workStart = ws; set.workEnd = we;
    }
    if (b.slotMinutes !== undefined) {
      const m = Number(b.slotMinutes);
      if (![30, 45, 50, 60, 90].includes(m)) bad('slotMinutes', 'Choose a valid session length');
      set.slotMinutes = m;
    }
  }

  // Preferences: only known keys, only expected types
  if (b.preferences && typeof b.preferences === 'object') {
    const p = b.preferences;
    const n = p.notifications || {}, a = p.appearance || {}, v = p.privacy || {};
    for (const k of ['enabled', 'email', 'push', 'sound']) if (typeof n[k] === 'boolean') set[`preferences.notifications.${k}`] = n[k];
    if (a.fontSize !== undefined) {
      const f = Number(a.fontSize);
      if (!Number.isFinite(f) || f < 12 || f > 22) bad('fontSize', 'Font size must be between 12 and 22');
      set['preferences.appearance.fontSize'] = f;
    }
    if (typeof a.language === 'string') set['preferences.appearance.language'] = a.language.slice(0, 10);
    if (typeof a.reduceMotion === 'boolean') set['preferences.appearance.reduceMotion'] = a.reduceMotion;
    for (const k of ['dataCollection', 'analytics', 'activityStatus', 'showInCommunity']) if (typeof v[k] === 'boolean') set[`preferences.privacy.${k}`] = v[k];
  }

  const Model = modelFor(req.auth.role);
  const updated = await Model.findByIdAndUpdate(user._id, { $set: set }, { new: true, runValidators: true });

  // Keep denormalised names in sync
  if (set.fullName) {
    const key = req.auth.role;
    await Promise.all([
      Post.updateMany({ 'author.id': user._id, 'author.role': key }, { $set: { 'author.name': set.fullName } }),
      Post.updateMany({}, { $set: { 'comments.$[c].author.name': set.fullName } }, { arrayFilters: [{ 'c.author.id': user._id, 'c.author.role': key }] }),
      Conversation.updateMany({ 'participants.id': user._id, 'participants.role': key }, { $set: { 'participants.$.name': set.fullName } }),
      key === 'student'
        ? Booking.updateMany({ student: user._id }, { $set: { studentName: set.fullName } })
        : Booking.updateMany({ counsellor: user._id }, { $set: { counsellorName: set.fullName } }),
    ]);
  }
  res.json(privateProfile(updated, req.auth.role));
}));

// ── Password / account ───────────────────────────────────────────────────
router.put('/password', wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const user = await loadAuthUser(req.auth);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  const ok = typeof currentPassword === 'string' && (/^\$2[aby]\$/.test(user.password)
    ? await bcrypt.compare(currentPassword, user.password) : user.password === currentPassword);
  if (!ok) bad('currentPassword', 'Current password is incorrect');
  if (typeof newPassword !== 'string' || newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
    bad('newPassword', 'New password must be at least 8 characters with a letter and a number');
  }
  if (newPassword === currentPassword) bad('newPassword', 'New password must be different from the current one');
  user.password = await hashPassword(newPassword);
  await user.save();
  res.json({ message: 'Password updated' });
}));

router.delete('/', wrap(async (req, res) => {
  const user = await loadAuthUser(req.auth);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  const ok = typeof req.body?.password === 'string' && (/^\$2[aby]\$/.test(user.password)
    ? await bcrypt.compare(req.body.password, user.password) : user.password === req.body.password);
  if (!ok) bad('password', 'Password is incorrect');
  const key = keyOf(req.auth.role, user._id);
  const field = req.auth.role === 'student' ? 'student' : 'counsellor';
  await Promise.all([
    Post.deleteMany({ 'author.id': user._id, 'author.role': req.auth.role }),
    Follow.deleteMany({ $or: [{ follower: key }, { following: key }] }),
    Notification.deleteMany({ owner: key }),
    UserData.deleteMany({ owner: key }),
    Booking.updateMany({ [field]: user._id, status: { $in: ['pending', 'accepted'] } }, { $set: { status: 'cancelled' } }),
    modelFor(req.auth.role).findByIdAndDelete(user._id),
  ]);
  res.json({ message: 'Account deleted' });
}));

// ── Data export ──────────────────────────────────────────────────────────
router.get('/export', wrap(async (req, res) => {
  const user = await loadAuthUser(req.auth);
  const key = keyOf(req.auth.role, req.auth.id);
  const field = req.auth.role === 'student' ? 'student' : 'counsellor';
  const [data, bookings, posts] = await Promise.all([
    UserData.find({ owner: key }).lean(),
    Booking.find({ [field]: req.auth.id }).lean(),
    Post.find({ 'author.id': req.auth.id, 'author.role': req.auth.role }).lean(),
  ]);
  res.setHeader('Content-Disposition', 'attachment; filename="mindora-my-data.json"');
  res.json({ exportedAt: new Date().toISOString(), profile: privateProfile(user, req.auth.role), data, bookings, posts });
}));

// ── Per-user stored data (journal, habits, …) ────────────────────────────
router.get('/data/:key', wrap(async (req, res) => {
  if (!DATA_KEYS.has(req.params.key)) return res.status(404).json({ message: 'Unknown data key' });
  const doc = await UserData.findOne({ owner: keyOf(req.auth.role, req.auth.id), key: req.params.key }).lean();
  res.json({ key: req.params.key, value: doc ? doc.value : null, updatedAt: doc?.updatedAt || null });
}));

router.put('/data/:key', wrap(async (req, res) => {
  if (!DATA_KEYS.has(req.params.key)) return res.status(404).json({ message: 'Unknown data key' });
  const { value } = req.body || {};
  if (JSON.stringify(value ?? null).length > 200_000) return res.status(413).json({ message: 'Data too large' });
  const doc = await UserData.findOneAndUpdate(
    { owner: keyOf(req.auth.role, req.auth.id), key: req.params.key },
    { $set: { value } }, { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res.json({ key: doc.key, value: doc.value, updatedAt: doc.updatedAt });
}));

// ── Daily check-in (streak) + mood ───────────────────────────────────────
const dayKey = (d) => d.toISOString().slice(0, 10);
function streakOf(dates) {
  const set = new Set(dates);
  let streak = 0;
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1); // today not yet checked in: count from yesterday
  while (set.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

router.post('/checkin', wrap(async (req, res) => {
  const owner = keyOf(req.auth.role, req.auth.id);
  const today = dayKey(new Date());
  const doc = await UserData.findOne({ owner, key: 'activity' });
  const dates = Array.isArray(doc?.value) ? doc.value : [];
  if (!dates.includes(today)) dates.push(today);
  const trimmed = dates.sort().slice(-400);
  await UserData.findOneAndUpdate({ owner, key: 'activity' }, { $set: { value: trimmed } }, { upsert: true });
  res.json({ streak: streakOf(trimmed), days: trimmed.slice(-7) });
}));

router.post('/mood', wrap(async (req, res) => {
  const score = Number(req.body?.score);
  if (!Number.isInteger(score) || score < 1 || score > 5) bad('score', 'Mood must be between 1 and 5');
  const owner = keyOf(req.auth.role, req.auth.id);
  const doc = await UserData.findOne({ owner, key: 'moods' });
  const moods = Array.isArray(doc?.value) ? doc.value : [];
  moods.push({ score, note: str(req.body?.note, 200) || '', at: new Date().toISOString() });
  const trimmed = moods.slice(-365);
  await UserData.findOneAndUpdate({ owner, key: 'moods' }, { $set: { value: trimmed } }, { upsert: true });
  res.status(201).json({ moods: trimmed.slice(-14) });
}));

// ── Student dashboard summary ────────────────────────────────────────────
router.get('/summary', wrap(async (req, res) => {
  const owner = keyOf(req.auth.role, req.auth.id);
  const field = req.auth.role === 'student' ? 'student' : 'counsellor';
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const [docs, bookings] = await Promise.all([
    UserData.find({ owner, key: { $in: ['moods', 'activity', 'journal', 'habits', 'gratitudes'] } }).lean(),
    Booking.find({ [field]: req.auth.id }).sort({ startsAt: 1 }).lean(),
  ]);
  const byKey = Object.fromEntries(docs.map((d) => [d.key, d.value]));
  const moods = Array.isArray(byKey.moods) ? byKey.moods : [];
  const activity = Array.isArray(byKey.activity) ? byKey.activity : [];
  const upcoming = bookings.filter((b) => b.status === 'accepted' && new Date(b.startsAt).getTime() + b.durationMinutes * 60000 > now.getTime());
  const completed = bookings.filter((b) => b.status === 'completed');
  const avgMood = moods.length ? moods.reduce((s, m) => s + m.score, 0) / moods.length : null;
  res.json({
    streak: streakOf(activity),
    activeDays: activity.slice(-7),
    moods: moods.slice(-14),
    averageMood: avgMood,
    todayMood: moods.filter((m) => m.at.slice(0, 10) === dayKey(now)).slice(-1)[0] || null,
    totalSessions: completed.length,
    sessionsThisWeek: completed.filter((b) => new Date(b.startsAt) >= weekAgo).length,
    pendingRequests: bookings.filter((b) => b.status === 'pending').length,
    nextBooking: upcoming[0] || null,
    upcomingCount: upcoming.length,
    journalEntries: Array.isArray(byKey.journal) ? byKey.journal.length : 0,
    habitsCount: Array.isArray(byKey.habits) ? byKey.habits.length : 0,
    gratitudes: Array.isArray(byKey.gratitudes) ? byKey.gratitudes.length : 0,
  });
}));

module.exports = router;
