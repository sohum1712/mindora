// Force Google/Cloudflare DNS before any MongoDB SRV lookup.
// Many home/office routers block or fail SRV records — this fixes it.
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const mongoose = require('mongoose');

const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 12000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
  minPoolSize: 2,
  retryWrites: true,
  w: 'majority',
};

let isConnected = false;
let retryTimer   = null;
// In production keep retrying forever (the platform health check reports "degraded" meanwhile).
const MAX_RETRIES = process.env.NODE_ENV === 'production' ? Infinity : 5;
let retryCount   = 0;

const connectDB = async () => {
  if (isConnected) return;

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('[MongoDB] ❌ MONGODB_URI is not set — DB features disabled.');
    return;
  }

  // Redact password in logs
  const safeUri = uri.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:***@');
  console.log(`[MongoDB] Connecting to ${safeUri} …`);

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, MONGO_OPTIONS);
    isConnected = true;
    retryCount  = 0;
    console.log(`[MongoDB] ✅ Connected: ${conn.connection.host} | DB: ${conn.connection.name}`);

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] ⚠  Disconnected — scheduling reconnect.');
      isConnected = false;
      scheduleRetry();
    });

    mongoose.connection.on('reconnected', () => {
      console.log('[MongoDB] ✅ Reconnected.');
      isConnected = true;
      retryCount  = 0;
    });

    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
      isConnected = false;
    });

  } catch (err) {
    isConnected = false;
    const hint  = diagnose(err.message);
    console.error(`[MongoDB] ❌ Connection failed: ${err.message}`);
    if (hint) console.error(`[MongoDB]    → ${hint}`);
    scheduleRetry();
  }
};

function scheduleRetry () {
  if (retryCount >= MAX_RETRIES) {
    console.warn(`[MongoDB] Gave up after ${MAX_RETRIES} retries. Restart the server to try again.`);
    return;
  }
  if (retryTimer) return; // already scheduled
  retryCount++;
  const delay = Math.min(5000 * retryCount, 30000);
  console.log(`[MongoDB] Retry ${retryCount}/${MAX_RETRIES} in ${delay / 1000}s…`);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    mongoose.connection.removeAllListeners();
    connectDB();
  }, delay);
}

function diagnose (msg) {
  if (msg.includes('bad auth') || msg.includes('authentication failed')) {
    return 'Wrong username or password. Go to MongoDB Atlas → Database Access and verify (or reset) the user credentials, then update MONGODB_URI in server/.env.';
  }
  if (msg.includes('ENOTFOUND') || msg.includes('ECONNREFUSED') || msg.includes('querySrv')) {
    return 'DNS/network error. Check your internet connection, or verify the cluster hostname in Atlas → Connect.';
  }
  if (msg.includes('IP') || msg.includes('whitelist') || msg.includes('not allowed')) {
    return 'Your IP is not whitelisted. Go to Atlas → Network Access → Add IP Address (or use 0.0.0.0/0 for development).';
  }
  if (msg.includes('timed out') || msg.includes('timeout')) {
    return 'Connection timed out. The cluster may be paused — resume it at cloud.mongodb.com.';
  }
  return null;
}

/** Returns true only when Mongoose is fully connected (readyState 1). */
const isDBConnected = () => mongoose.connection.readyState === 1;

module.exports = { connectDB, isDBConnected };
