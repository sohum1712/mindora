// Force Node to use Google DNS — fixes querySrv ECONNREFUSED on routers that don't support SRV records
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const config = require('./config');
const { connectDB, isDBConnected } = require('./db/connection');

// Connect to MongoDB
connectDB();

const app = express();

// Behind a reverse proxy / load balancer (Render, Railway, nginx…) req.ip must be the client IP,
// otherwise rate limiting would treat every visitor as the same address.
if (process.env.TRUST_PROXY) app.set('trust proxy', /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);
app.disable('x-powered-by');

// Middleware
// CORS configuration
const allowedOrigins = config.corsOrigins;

app.use(helmet());
app.use(compression());
// In development any localhost / loopback / private-LAN origin is accepted (Vite may pick another
// port, or be opened via the Network URL). In production only CORS_ORIGINS is allowed.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (curl, server-to-server, mobile apps)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (config.nodeEnv !== 'production' && LOCAL_ORIGIN.test(origin)) return callback(null, true);
    console.warn(`[cors] blocked origin ${origin} — add it to CORS_ORIGINS in server/.env if it should be allowed`);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '100kb' }));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: 'Too many requests, please try again later.'
});

// Import routes
const loginRoutes = require('./routes/login');
const signupRoutes = require('./routes/signup');
const counsellorRoutes = require('./routes/counsellor');
const feedbackRoutes = require('./routes/feedback');
const meRoutes = require('./routes/me');
const counsellorsRoutes = require('./routes/counsellors');
const bookingRoutes = require('./routes/bookings');
const communityRoutes = require('./routes/community');
const messageRoutes = require('./routes/messages');
const notificationRoutes = require('./routes/notifications');
const resourceRoutes = require('./routes/resources');
const tavusRoutes = require('./routes/tavus');
const chatRoutes = require('./routes/chat');

// Routes
app.use('/api', apiLimiter);

// Liveness: the process is up.  Readiness: it can also serve database-backed requests.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
});
app.get('/api/health/ready', (req, res) => {
  const db = isDBConnected();
  res.status(db ? 200 : 503).json({ status: db ? 'ready' : 'degraded', database: db ? 'connected' : 'disconnected' });
});

// Fail fast (instead of hanging ~10s on buffered queries) when MongoDB is down.
const requireDB = (req, res, next) =>
  isDBConnected() ? next() : res.status(503).json({ message: 'Database unavailable. Please try again shortly.' });

app.use('/api/login', requireDB, loginRoutes);
app.use('/api/signup', requireDB, signupRoutes);
app.use('/api/counsellor', requireDB, counsellorRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/me', requireDB, meRoutes);
app.use('/api/counsellors', requireDB, counsellorsRoutes);
app.use('/api/bookings', requireDB, bookingRoutes);
app.use('/api/community', requireDB, communityRoutes);
app.use('/api/messages', requireDB, messageRoutes);
app.use('/api/notifications', requireDB, notificationRoutes);
app.use('/api/resources', requireDB, resourceRoutes);

app.use('/api/tavus', tavusRoutes);
app.use('/api/chat', chatRoutes);

// Unknown API routes return JSON instead of an HTML page
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// Error handling middleware
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON in request body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large' });
  console.error('Server error:', err);
  res.status(500).json({
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Start server
const PORT = config.port;
const server = app.listen(PORT, () => {
  console.log(`Server running in ${config.nodeEnv} mode on port ${PORT}`);
});

// Graceful shutdown so in-flight requests finish when the platform restarts the container
const shutdown = (signal) => {
  console.log(`${signal} received — shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
};
['SIGTERM', 'SIGINT'].forEach((sig) => process.on(sig, () => shutdown(sig)));
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

module.exports = app;
