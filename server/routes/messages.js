const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { authenticate } = require('../middleware/auth');
const { modelFor, keyOf, loadAuthUser, notify } = require('../utils/users');

router.use(authenticate);

const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'Conversation already exists' });
    console.error('[messages]', e); res.status(500).json({ message: 'Server error' });
  }
};

const meKey = (req) => keyOf(req.auth.role, req.auth.id);

function shapeConv(c, me) {
  const other = c.participants.find((p) => keyOf(p.role, p.id) !== me) || c.participants[0];
  const mine = c.participants.find((p) => keyOf(p.role, p.id) === me);
  return {
    id: String(c._id),
    with: { id: String(other.id), role: other.role, name: other.name },
    lastMessage: c.lastMessage,
    lastMessageAt: c.lastMessageAt,
    lastReadAt: mine?.lastReadAt,
  };
}

async function loadConv(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(400).json({ message: 'Invalid id' }); return null; }
  const c = await Conversation.findById(req.params.id);
  if (!c || !c.keys.includes(meKey(req))) { res.status(404).json({ message: 'Conversation not found' }); return null; }
  return c;
}

router.get('/conversations', wrap(async (req, res) => {
  const me = meKey(req);
  const convs = await Conversation.find({ keys: me }).sort({ lastMessageAt: -1 }).limit(100);
  const out = await Promise.all(convs.map(async (c) => {
    const s = shapeConv(c, me);
    s.unread = await Message.countDocuments({ conversation: c._id, sender: { $ne: me }, createdAt: { $gt: s.lastReadAt || new Date(0) } });
    return s;
  }));
  res.json(out);
}));

router.get('/unread-count', wrap(async (req, res) => {
  const me = meKey(req);
  const convs = await Conversation.find({ keys: me });
  let n = 0;
  for (const c of convs) {
    const mine = c.participants.find((p) => keyOf(p.role, p.id) === me);
    n += await Message.countDocuments({ conversation: c._id, sender: { $ne: me }, createdAt: { $gt: mine?.lastReadAt || new Date(0) } });
  }
  res.json({ unread: n });
}));

// Find or create a 1-to-1 conversation
router.post('/conversations', wrap(async (req, res) => {
  const { role, id } = req.body || {};
  if (!['student', 'counsellor'].includes(role) || !mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid recipient' });
  const me = meKey(req);
  const other = keyOf(role, id);
  if (other === me) return res.status(400).json({ message: 'You can’t message yourself' });
  const [meUser, otherUser] = await Promise.all([loadAuthUser(req.auth), modelFor(role).findById(id).select('fullName')]);
  if (!otherUser) return res.status(404).json({ message: 'User not found' });

  const pairKey = [me, other].sort().join('|');
  let conv = await Conversation.findOne({ pairKey });
  if (!conv) {
    conv = await Conversation.create({
      pairKey, keys: [me, other],
      participants: [
        { id: meUser._id, role: req.auth.role, name: meUser.fullName },
        { id: otherUser._id, role, name: otherUser.fullName },
      ],
    });
  }
  res.status(201).json(shapeConv(conv, me));
}));

router.get('/conversations/:id/messages', wrap(async (req, res) => {
  const c = await loadConv(req, res); if (!c) return;
  const me = meKey(req);
  const q = { conversation: c._id };
  if (req.query.after) { const d = new Date(req.query.after); if (!Number.isNaN(d.getTime())) q.createdAt = { $gt: d }; }
  const msgs = await Message.find(q).sort({ createdAt: 1 }).limit(200);
  await Conversation.updateOne({ _id: c._id, 'participants.role': req.auth.role, 'participants.id': new mongoose.Types.ObjectId(req.auth.id) }, { $set: { 'participants.$.lastReadAt': new Date() } });
  res.json({
    conversation: shapeConv(c, me),
    messages: msgs.map((m) => ({ id: String(m._id), text: m.text, at: m.createdAt, mine: m.sender === me, senderName: m.senderName })),
  });
}));

router.post('/conversations/:id/messages', wrap(async (req, res) => {
  const c = await loadConv(req, res); if (!c) return;
  const text = String(req.body?.text ?? '').trim();
  if (!text) return res.status(400).json({ message: 'Type a message first' });
  if (text.length > 2000) return res.status(400).json({ message: 'Messages can be up to 2000 characters' });
  const me = meKey(req);
  const mine = c.participants.find((p) => keyOf(p.role, p.id) === me);
  const m = await Message.create({ conversation: c._id, sender: me, senderName: mine.name, text });
  c.lastMessage = text.slice(0, 120); c.lastMessageAt = m.createdAt; await c.save();
  const other = c.participants.find((p) => keyOf(p.role, p.id) !== me);
  notify(other.role, other.id, { type: 'message', title: `Message from ${mine.name}`, body: text.slice(0, 80), link: `/chats?c=${c._id}` });
  res.status(201).json({ id: String(m._id), text: m.text, at: m.createdAt, mine: true, senderName: mine.name });
}));

module.exports = router;
