require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';

const required = (name) => {
  const v = process.env[name];
  if (!v) {
    if (nodeEnv === 'production') throw new Error(`Missing required env var ${name}`);
    console.warn(`[config] ${name} is not set — related features will not work.`);
  }
  return v;
};

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (nodeEnv === 'production') throw new Error('Missing required env var JWT_SECRET');
  jwtSecret = require('crypto').randomBytes(32).toString('hex');
  console.warn('[config] JWT_SECRET not set — using a random one; logins reset on every restart.');
}

module.exports = {
  port: process.env.PORT || 3001,
  nodeEnv,
  tavusApiKey: required('TAVUS_API_KEY'),
  tavusApiUrl: process.env.TAVUS_API_URL || 'https://tavusapi.com/v2',
  replicaId: required('TAVUS_REPLICA_ID'),
  defaultPersonaId: process.env.TAVUS_DEFAULT_PERSONA_ID,
  mongodbUri: required('MONGODB_URI'),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGINS ||
    'http://localhost:8080,http://localhost:8081,http://127.0.0.1:8080,http://127.0.0.1:8081')
    .split(',').map((s) => s.trim()).filter(Boolean),
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 1500,
  },
};
