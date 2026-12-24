const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const { authenticate } = require('../middleware/auth');
const { modelFor, keyOf, parseKey, loadAuthUser, notify } = require('../utils/users');
const Student = require('../models/Student');
const Counsellor = require('../models/Counsellor');

router.use(authenticate);

const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); } catch (e) {
    if (e.name === 'ValidationError') return res.status(400).json({ message: Object.values(e.errors)[0]?.message || 'Invalid data' });
    console.error('[community]', e); res.status(500).json({ message: 'Server error' });
  }
};

const extractTags = (text, extra = []) => {
  const found = (text.match(/#[\p{L}\p{N}_]{2,30}/gu) || []).map((t) => t.slice(1).toLowerCase());
  const given = (Array.isArray(extra) ? extra : []).map((t) => String(t).replace(/^#/, '').trim().toLowerCase()).filter((t) => /^[\p{L}\p{N}_]{2,30}$/u.test(t));
  return [...new Set([...found, ...given])].slice(0, 5);
};

function shapePost(p, meKey) {
  const o = p.toObject ? p.toObject() : p;
  return {
    id: String(o._id),
    author: { id: String(o.author.id), role: o.author.role, name: o.author.name },
    content: o.content,
    tags: o.tags,
    createdAt: o.createdAt,
    likeCount: o.likes.length,
    likedByMe: o.likes.includes(meKey),
    commentCount: o.comments.length,
    comments: o.comments.slice(-30).map((c) => ({
      id: String(c._id),
      author: { id: String(c.author.id), role: c.author.role, name: c.author.name },
      content: c.content,
      createdAt: c.createdAt,
    })),
    mine: o.author.role === meKey.split(':')[0] && String(o.author.id) === meKey.split(':')[1],
  };
}

// ── Feed ─────────────────────────────────────────────────────────────────
router.get('/posts', wrap(async (req, res) => {
  const me = keyOf(req.auth.role, req.auth.id);
  const limit = Math.min(parseInt(req.query.limit, 10) || 15, 40);
  const q = {};
  if (req.query.before) { const d = new Date(req.query.before); if (!Number.isNaN(d.getTime())) q.createdAt = { $lt: d }; }
  if (req.query.tag) q.tags = String(req.query.tag).toLowerCase().replace(/^#/, '');
  if (req.query.q) {
    const esc = String(req.query.q).slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    q.$or = [{ content: new RegExp(esc, 'i') }, { 'author.name': new RegExp(esc, 'i') }];
  }
  if (req.query.author) {
    const k = parseKey(req.query.author);
    if (k) { q['author.role'] = k.role; q['author.id'] = new mongoose.Types.ObjectId(k.id); }
  }
  if (req.query.feed === 'following') {
    const follows = await Follow.find({ follower: me }).lean();
    const ors = follows.map((f) => parseKey(f.following)).filter(Boolean)
      .map((k) => ({ 'author.role': k.role, 'author.id': new mongoose.Types.ObjectId(k.id) }));
    ors.push({ 'author.role': req.auth.role, 'author.id': new mongoose.Types.ObjectId(req.auth.id) });
    q.$and = [{ $or: ors }];
  }
  const posts = await Post.find(q).sort({ createdAt: -1 }).limit(limit + 1);
  const hasMore = posts.length > limit;
  res.json({ posts: posts.slice(0, limit).map((p) => shapePost(p, me)), hasMore });
}));

router.post('/posts', wrap(async (req, res) => {
  const content = String(req.body?.content ?? '').trim();
  if (!content) return res.status(400).json({ message: 'Write something to share', field: 'content' });
  if (content.length > 1000) return res.status(400).json({ message: 'Posts can be up to 1000 characters', field: 'content' });
  const user = await loadAuthUser(req.auth);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  const post = await Post.create({
    author: { id: user._id, role: req.auth.role, name: user.fullName },
    content, tags: extractTags(content, req.body?.tags),
  });
  res.status(201).json(shapePost(post, keyOf(req.auth.role, req.auth.id)));
}));

router.delete('/posts/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const p = await Post.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Post not found' });
  if (p.author.role !== req.auth.role || String(p.author.id) !== req.auth.id) return res.status(403).json({ message: 'You can only delete your own posts' });
  await p.deleteOne();
  res.json({ message: 'Post deleted' });
}));

router.post('/posts/:id/like', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const me = keyOf(req.auth.role, req.auth.id);
  const p = await Post.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Post not found' });
  const liked = p.likes.includes(me);
  if (liked) p.likes.pull(me); else p.likes.push(me);
  await p.save();
  if (!liked && keyOf(p.author.role, p.author.id) !== me) {
    const user = await loadAuthUser(req.auth);
    notify(p.author.role, p.author.id, { type: 'like', title: 'New like', body: `${user?.fullName || 'Someone'} liked your post`, link: '/community' });
  }
  res.json({ likedByMe: !liked, likeCount: p.likes.length });
}));

router.post('/posts/:id/comments', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const content = String(req.body?.content ?? '').trim();
  if (!content) return res.status(400).json({ message: 'Write a comment first', field: 'content' });
  if (content.length > 500) return res.status(400).json({ message: 'Comments can be up to 500 characters', field: 'content' });
  const p = await Post.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Post not found' });
  const user = await loadAuthUser(req.auth);
  p.comments.push({ author: { id: user._id, role: req.auth.role, name: user.fullName }, content });
  await p.save();
  if (keyOf(p.author.role, p.author.id) !== keyOf(req.auth.role, req.auth.id)) {
    notify(p.author.role, p.author.id, { type: 'comment', title: 'New comment', body: `${user.fullName}: ${content.slice(0, 80)}`, link: '/community' });
  }
  res.status(201).json(shapePost(p, keyOf(req.auth.role, req.auth.id)));
}));

router.delete('/posts/:id/comments/:cid', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const p = await Post.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Post not found' });
  const c = p.comments.id(req.params.cid);
  if (!c) return res.status(404).json({ message: 'Comment not found' });
  const mineComment = c.author.role === req.auth.role && String(c.author.id) === req.auth.id;
  const minePost = p.author.role === req.auth.role && String(p.author.id) === req.auth.id;
  if (!mineComment && !minePost) return res.status(403).json({ message: 'You can’t delete this comment' });
  c.deleteOne(); await p.save();
  res.json(shapePost(p, keyOf(req.auth.role, req.auth.id)));
}));

// ── People ───────────────────────────────────────────────────────────────
router.get('/suggestions', wrap(async (req, res) => {
  const me = keyOf(req.auth.role, req.auth.id);
  const follows = await Follow.find({ follower: me }).lean();
  const followed = new Set(follows.map((f) => f.following));
  const hide = { 'preferences.privacy.showInCommunity': { $ne: false } };
  const [students, counsellors] = await Promise.all([
    Student.find(hide).select('fullName university bio').limit(30).lean(),
    Counsellor.find(hide).select('fullName specialization bio').limit(30).lean(),
  ]);
  const all = [
    ...counsellors.map((c) => ({ id: String(c._id), role: 'counsellor', name: c.fullName, subtitle: c.specialization || 'Counsellor' })),
    ...students.map((s) => ({ id: String(s._id), role: 'student', name: s.fullName, subtitle: s.university || 'Student' })),
  ].filter((u) => keyOf(u.role, u.id) !== me && !followed.has(keyOf(u.role, u.id)));
  res.json(all.slice(0, 6));
}));

router.get('/following', wrap(async (req, res) => {
  const me = keyOf(req.auth.role, req.auth.id);
  const [following, followers] = await Promise.all([Follow.countDocuments({ follower: me }), Follow.countDocuments({ following: me })]);
  const ids = (await Follow.find({ follower: me }).lean()).map((f) => f.following);
  res.json({ following, followers, keys: ids });
}));

router.post('/follow', wrap(async (req, res) => {
  const target = parseKey(keyOf(req.body?.role, req.body?.id));
  if (!target) return res.status(400).json({ message: 'Invalid user' });
  const me = keyOf(req.auth.role, req.auth.id);
  const key = keyOf(target.role, target.id);
  if (key === me) return res.status(400).json({ message: 'You can’t follow yourself' });
  const person = await modelFor(target.role).findById(target.id).select('fullName');
  if (!person) return res.status(404).json({ message: 'User not found' });
  const existing = await Follow.findOne({ follower: me, following: key });
  if (existing) { await existing.deleteOne(); return res.json({ following: false }); }
  await Follow.create({ follower: me, following: key });
  const user = await loadAuthUser(req.auth);
  notify(target.role, target.id, { type: 'follow', title: 'New follower', body: `${user?.fullName || 'Someone'} started following you`, link: '/community' });
  res.json({ following: true });
}));

router.get('/trending', wrap(async (req, res) => {
  const since = new Date(Date.now() - 30 * 86400000);
  const rows = await Post.aggregate([
    { $match: { createdAt: { $gte: since } } }, { $unwind: '$tags' },
    { $group: { _id: '$tags', posts: { $sum: 1 } } }, { $sort: { posts: -1, _id: 1 } }, { $limit: 6 },
  ]);
  res.json(rows.map((r) => ({ tag: r._id, posts: r.posts })));
}));

module.exports = router;
