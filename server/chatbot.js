/**
 * Optional standalone chat service (port CHAT_PORT, default 5001).
 * The main API already serves the same endpoint at POST /api/chat, so this is only needed
 * if you want to run the chat proxy as a separate process.
 */
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const chatRouter = require('./routes/chat');

const app = express();
const allowed = (process.env.CORS_ORIGINS || 'http://localhost:8080,http://localhost:8081').split(',').map((o) => o.trim()).filter(Boolean);
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use(cors({
  origin: (origin, cb) => (!origin || allowed.includes(origin) || (process.env.NODE_ENV !== 'production' && LOCAL.test(origin)) ? cb(null, true) : cb(new Error('Origin not allowed'), false)),
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json({ limit: '20kb' }));
app.use('/chat', chatRouter);
app.get('/health', (req, res) => res.redirect('/chat/health'));

const PORT = process.env.CHAT_PORT || 5001;
app.listen(PORT, () => console.log(`Chat service listening on port ${PORT}`));
