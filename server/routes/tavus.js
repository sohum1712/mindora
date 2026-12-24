const express = require('express');
const axios = require('axios');
const router = express.Router();
const config = require('../config');
const { authenticate } = require('../middleware/auth');

const STALE_MS = 30 * 60 * 1000;

const tavus = axios.create({
  baseURL: config.tavusApiUrl,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json', 'x-api-key': config.tavusApiKey },
});

/**
 * conversationId -> { owner, createdAt }.  Conversations are tracked per user so that one
 * user can never list, end or replace another user's conversation.
 */
const conversations = new Map();
const byOwner = new Map(); // owner ("role:id") -> conversationId

const ownerKey = (req) => `${req.auth.role}:${req.auth.id}`;
const upstreamMessage = (e) => e.response?.data?.message || e.response?.data?.error || e.message;

async function endUpstream(id) {
  try { await tavus.post(`/conversations/${id}/end`); } catch (e) {
    if (e.response?.status !== 404) console.warn('[tavus] end failed:', e.response?.status || e.message);
  }
  const rec = conversations.get(id);
  if (rec && byOwner.get(rec.owner) === id) byOwner.delete(rec.owner);
  conversations.delete(id);
}

/** Replica details shown on the landing page (public, trimmed to the fields the UI uses). */
router.get('/replica', async (req, res) => {
  try {
    const { data } = await tavus.get(`/replicas/${config.replicaId}`);
    res.json({
      replica_id: data.replica_id,
      replica_name: data.replica_name,
      status: data.status,
      thumbnail_video_url: data.thumbnail_video_url,
      model_name: data.model_name,
    });
  } catch (e) {
    console.error('[tavus] replica:', e.response?.status || e.message);
    res.status(e.response?.status === 404 ? 404 : 502).json({ message: 'The AI companion is unavailable right now.' });
  }
});

router.get('/conversation/active', authenticate, (req, res) => {
  const id = byOwner.get(ownerKey(req));
  res.json({ active: Boolean(id), conversation: id ? { id, createdAt: conversations.get(id).createdAt } : null });
});

router.post('/conversation', authenticate, async (req, res) => {
  const owner = ownerKey(req);
  const payload = { replica_id: config.replicaId };
  if (config.defaultPersonaId) payload.persona_id = config.defaultPersonaId;

  // One live conversation per user: end their previous one first.
  const previous = byOwner.get(owner);
  if (previous) await endUpstream(previous);

  const create = () => tavus.post('/conversations', payload);
  try {
    let response;
    try {
      response = await create();
    } catch (e) {
      const limit = e.response?.status === 400 && /maximum concurrent conversations/i.test(JSON.stringify(e.response?.data || ''));
      if (!limit) throw e;
      // Free capacity by ending conversations *we* started more than 30 minutes ago, then retry once.
      const stale = [...conversations.entries()].filter(([, r]) => Date.now() - r.createdAt > STALE_MS).map(([id]) => id);
      await Promise.all(stale.map(endUpstream));
      response = await create();
    }
    const id = response.data.conversation_id || response.data.id;
    conversations.set(id, { owner, createdAt: Date.now() });
    byOwner.set(owner, id);
    res.json({ ...response.data, id, isNewConversation: true });
  } catch (e) {
    console.error('[tavus] create:', e.response?.status || e.message);
    const busy = e.response?.status === 400 && /maximum concurrent conversations/i.test(JSON.stringify(e.response?.data || ''));
    // Account / billing / key problems on our side must not leak to end users (details are in the log above).
    const unavailable = [401, 402, 403].includes(e.response?.status);
    const message = busy
      ? 'The companion is busy right now. Please try again in a few minutes.'
      : unavailable
        ? 'The AI avatar is temporarily unavailable. Please try again later or use the chat helper.'
        : `Could not start the session: ${upstreamMessage(e)}`;
    res.status(busy || unavailable ? 503 : e.response?.status && e.response.status < 500 ? 502 : 500).json({ message, code: 'CONVERSATION_CREATION_ERROR' });
  }
});

router.post('/conversations/:id/end', authenticate, async (req, res) => {
  const rec = conversations.get(req.params.id);
  // Idempotent: unknown or already-ended conversations count as ended.
  if (!rec) return res.json({ success: true, ended: false });
  if (rec.owner !== ownerKey(req)) return res.status(403).json({ message: 'You can only end your own conversation.' });
  await endUpstream(req.params.id);
  res.json({ success: true, ended: true });
});

module.exports = router;
