const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');
const { keyOf } = require('../utils/users');

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const owner = keyOf(req.auth.role, req.auth.id);
    const [items, unread] = await Promise.all([
      Notification.find({ owner }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ owner, read: false }),
    ]);
    res.json({
      unread,
      items: items.map((n) => ({ id: String(n._id), type: n.type, title: n.title, body: n.body, link: n.link, read: n.read, createdAt: n.createdAt })),
    });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ owner: keyOf(req.auth.role, req.auth.id), read: false }, { $set: { read: true } });
  res.json({ unread: 0 });
});

router.post('/:id/read', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  await Notification.updateOne({ _id: req.params.id, owner: keyOf(req.auth.role, req.auth.id) }, { $set: { read: true } });
  res.json({ ok: true });
});

module.exports = router;
