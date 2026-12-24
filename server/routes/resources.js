const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const SharedResource = require('../models/SharedResource');
const { authenticate, requireRole } = require('../middleware/auth');
const { loadAuthUser } = require('../utils/users');

router.use(authenticate);

const TABS = ['articles', 'guides', 'videos', 'tools', 'faq', 'audios'];
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

// Resources added by counsellors, visible to everyone
router.get('/', async (req, res) => {
  try {
    const rows = await SharedResource.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json(rows.map((r) => ({ id: String(r._id), tab: r.tab, resource: r.resource, authorId: String(r.author.id), createdAt: r.createdAt })));
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', requireRole('counsellor'), async (req, res) => {
  try {
    const { tab, resource } = req.body || {};
    if (!TABS.includes(tab)) return res.status(400).json({ message: 'Invalid resource type', field: 'tab' });
    const title = clip(resource?.title, 150);
    const description = clip(resource?.description, 1000);
    if (!title) return res.status(400).json({ message: 'A title is required', field: 'title' });
    if (!description) return res.status(400).json({ message: 'A description is required', field: 'description' });
    const user = await loadAuthUser(req.auth);
    const clean = { ...resource, title, description, author: clip(resource?.author, 80) || user.fullName };
    for (const k of ['thumbnail', 'avatar', 'link', 'url', 'body']) if (clean[k] !== undefined) clean[k] = clip(String(clean[k]), 4000);
    const doc = await SharedResource.create({ tab, resource: clean, author: { id: user._id, name: user.fullName } });
    res.status(201).json({ id: String(doc._id), tab: doc.tab, resource: doc.resource, authorId: String(user._id), createdAt: doc.createdAt });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id', requireRole('counsellor'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const doc = await SharedResource.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Resource not found' });
    if (String(doc.author.id) !== req.auth.id) return res.status(403).json({ message: 'You can only remove your own resources' });
    await doc.deleteOne();
    res.json({ message: 'Resource removed' });
  } catch (e) { console.error(e); res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;
