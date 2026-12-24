/**
 * scripts/seedPilotData.js
 *
 * Seeds the 117-participant synthetic pilot dataset into MongoDB.
 *
 * Each document stored in the `feedback` collection includes:
 *   - participantId   (e.g. "P001") — for traceability
 *   - participantName — synthetic name as provided
 *   - modality        — one of: "Text-only" | "Voice-only" | "Voice with Avatar"
 *   - ratings         — raw Q2–Q9 Likert scores (1–5)
 *   - scores          — four pre-computed composites (matches Feedback model schema)
 *       • usability               = mean(Q2, Q9)
 *       • empathy_social_presence = mean(Q3, Q4)
 *       • stigma_reduction        = mean(Q5, Q6)
 *       • help_seeking_intention  = mean(Q7, Q8)
 *   - source          — "synthetic_pilot_v1" (distinguishes seed data from live responses)
 *   - createdAt       — preserved from pilot dataset (all set to study date 2026-06-01)
 *
 * Usage:
 *   node scripts/seedPilotData.js
 *
 * Safe to re-run — checks for existing pilot data by source tag before inserting.
 */

'use strict';

// Force Node to use Google DNS — same fix applied in server.js for routers
// that block SRV records needed by MongoDB Atlas connection strings.
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

// ─── DB connection ────────────────────────────────────────────────────────────

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('[Seed] MONGODB_URI is not set. Aborting.');
  process.exit(1);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const r2 = (v) => Math.round(v * 100) / 100;

function computeScores(r) {
  return {
    usability:               r2((r.q2 + r.q9) / 2),
    empathy_social_presence: r2((r.q3 + r.q4) / 2),
    stigma_reduction:        r2((r.q5 + r.q6) / 2),
    help_seeking_intention:  r2((r.q7 + r.q8) / 2),
  };
}

// ─── Mongoose schema (inline — avoids circular import issues in seed scripts) ─

const ratingsSchema = new mongoose.Schema({
  q2: Number, q3: Number, q4: Number, q5: Number,
  q6: Number, q7: Number, q8: Number, q9: Number,
}, { _id: false });

const scoresSchema = new mongoose.Schema({
  usability: Number, empathy_social_presence: Number,
  stigma_reduction: Number, help_seeking_intention: Number,
}, { _id: false });

const feedbackSchema = new mongoose.Schema({
  participantId:   { type: String, index: true },
  participantName: { type: String },
  modality:        { type: String, required: true, index: true },
  ratings:         { type: ratingsSchema, required: true },
  scores:          { type: scoresSchema, default: {} },
  comments:        { type: String, default: '' },
  source:          { type: String, default: 'live', index: true },
}, {
  timestamps: true,
  collection: 'feedback',
});

// Reuse model if already compiled (handles re-runs in watch mode)
const Feedback = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);

// ─── Raw pilot data ───────────────────────────────────────────────────────────
// Source: ZeoAI-117-Student-Synthetic-Pilot-Data.xlsx
// Columns: participantId, participantName, modality, q2, q3, q4, q5, q6, q7, q8, q9

const RAW = [
  ["P001","Rahul Sharma",    "Voice with Avatar", 5,4,4,5,4,3,5,3],
  ["P002","Aditi Nair",      "Voice with Avatar", 5,5,3,5,3,4,4,5],
  ["P003","Meera Singh",     "Voice-only",        3,2,5,5,5,3,4,5],
  ["P004","Karthik Mishra",  "Voice with Avatar", 4,4,4,3,4,5,5,5],
  ["P005","Rohan Pillai",    "Voice with Avatar", 5,5,3,2,4,3,4,3],
  ["P006","Vivek Patel",     "Voice with Avatar", 5,3,4,5,5,4,2,5],
  ["P007","Vivaan Reddy",    "Voice with Avatar", 4,5,2,4,5,4,4,5],
  ["P008","Kavya Nair",      "Voice with Avatar", 4,5,5,3,5,4,5,5],
  ["P009","Shruti Naidu",    "Voice with Avatar", 4,5,4,5,5,4,5,4],
  ["P010","Vivaan Mishra",   "Voice with Avatar", 5,5,5,5,5,5,5,5],
  ["P011","Ishita Mishra",   "Voice-only",        3,4,4,2,3,5,4,5],
  ["P012","Pranav Nair",     "Voice with Avatar", 4,5,4,4,2,3,5,5],
  ["P013","Abhishek Pillai", "Voice with Avatar", 5,5,3,4,3,4,3,5],
  ["P014","Aditi Sharma",    "Voice with Avatar", 3,4,4,5,3,5,2,5],
  ["P015","Ananya Shah",     "Voice with Avatar", 5,2,5,4,4,4,4,3],
  ["P016","Yash Iyer",       "Voice with Avatar", 5,5,5,5,3,3,5,4],
  ["P017","Nikhil Mehta",    "Voice with Avatar", 2,4,4,5,5,3,5,5],
  ["P018","Yash Kumar",      "Voice with Avatar", 4,3,4,3,5,3,5,5],
  ["P019","Rohan Verma",     "Voice with Avatar", 5,4,5,5,4,4,4,4],
  ["P020","Karthik Joshi",   "Voice with Avatar", 3,5,4,3,5,2,4,5],
  ["P021","Dhruv Naidu",     "Text-only",         4,4,2,3,4,4,4,5],
  ["P022","Sneha Patel",     "Voice with Avatar", 4,5,1,5,1,5,2,4],
  ["P023","Ritesh Mishra",   "Voice with Avatar", 5,5,2,5,5,3,4,4],
  ["P024","Rahul Verma",     "Voice with Avatar", 4,4,4,5,4,2,5,5],
  ["P025","Rohan Mishra",    "Voice with Avatar", 4,3,5,3,4,5,5,5],
  ["P026","Riya Naidu",      "Voice with Avatar", 4,5,4,5,4,5,5,4],
  ["P027","Manav Pillai",    "Voice with Avatar", 4,5,4,5,5,2,5,5],
  ["P028","Ishita Reddy",    "Voice with Avatar", 5,5,3,3,4,5,5,4],
  ["P029","Aditya Nair",     "Voice with Avatar", 5,4,5,5,5,4,5,4],
  ["P030","Riya Reddy",      "Text-only",         5,2,5,5,4,3,4,5],
  ["P031","Meera Kumar",     "Voice with Avatar", 5,4,4,5,4,5,5,4],
  ["P032","Varun Iyer",      "Voice-only",        4,4,5,5,1,4,5,4],
  ["P033","Ritesh Joshi",    "Voice with Avatar", 4,3,5,3,4,3,4,5],
  ["P034","Ananya Joshi",    "Voice with Avatar", 4,3,4,5,4,5,5,5],
  ["P035","Dhruv Mehta",     "Voice with Avatar", 4,3,5,4,3,2,5,5],
  ["P036","Aditi Reddy",     "Voice with Avatar", 5,5,2,2,4,2,5,2],
  ["P037","Swathi Gupta",    "Voice with Avatar", 4,2,5,4,5,5,5,4],
  ["P038","Tanvi Nair",      "Voice with Avatar", 3,4,4,5,5,4,5,5],
  ["P039","Ananya Kulkarni", "Voice with Avatar", 3,5,4,5,5,5,3,5],
  ["P040","Keerthi Nair",    "Voice with Avatar", 4,4,4,5,2,5,1,4],
  ["P041","Harsh Patel",     "Voice with Avatar", 5,5,5,5,4,5,3,4],
  ["P042","Meera Patel",     "Voice-only",        3,5,2,5,5,4,4,5],
  ["P043","Harsh Verma",     "Voice with Avatar", 5,5,3,5,5,3,4,4],
  ["P044","Kavya Pillai",    "Voice-only",        5,5,3,4,2,4,4,4],
  ["P045","Harsh Mehta",     "Voice with Avatar", 5,5,3,5,4,5,5,4],
  ["P046","Pooja Verma",     "Voice with Avatar", 4,5,3,5,5,4,4,4],
  ["P047","Ritesh Singh",    "Voice with Avatar", 4,4,5,4,5,5,2,5],
  ["P048","Sneha Singh",     "Voice with Avatar", 4,4,5,5,4,3,4,5],
  ["P049","Priya Mishra",    "Voice with Avatar", 3,4,5,5,4,5,3,5],
  ["P050","Tanvi Iyer",      "Voice with Avatar", 5,5,3,5,4,4,4,5],
  ["P051","Anjali Shah",     "Voice with Avatar", 4,3,5,5,5,4,4,4],
  ["P052","Anjali Verma",    "Voice with Avatar", 5,4,4,4,5,3,5,3],
  ["P053","Manav Nair",      "Voice with Avatar", 5,5,4,5,2,5,2,5],
  ["P054","Akash Yadav",     "Voice with Avatar", 3,4,5,3,4,4,5,5],
  ["P055","Pooja Reddy",     "Voice with Avatar", 4,4,5,5,4,5,5,5],
  ["P056","Arjun Kumar",     "Voice with Avatar", 4,5,2,5,5,4,5,4],
  ["P057","Nikhil Gupta",    "Voice with Avatar", 5,4,4,2,5,3,4,5],
  ["P058","Vivek Naidu",     "Voice with Avatar", 3,4,3,5,4,4,4,5],
  ["P059","Sai Verma",       "Voice-only",        5,4,4,2,5,1,4,4],
  ["P060","Varun Naidu",     "Voice with Avatar", 5,2,5,5,4,5,3,5],
  ["P061","Ritesh Yadav",    "Voice with Avatar", 5,4,5,5,2,5,4,5],
  ["P062","Sneha Mishra",    "Voice with Avatar", 5,3,5,4,4,5,4,5],
  ["P063","Aarav Kumar",     "Voice with Avatar", 4,4,4,5,5,4,4,5],
  ["P064","Riya Shah",       "Voice with Avatar", 4,5,4,5,4,1,5,5],
  ["P065","Aarav Iyer",      "Voice with Avatar", 4,4,5,5,4,3,4,5],
  ["P066","Shruti Gupta",    "Voice with Avatar", 4,5,3,4,5,4,4,5],
  ["P067","Shruti Kumar",    "Voice with Avatar", 3,4,4,5,5,5,5,5],
  ["P068","Nandini Yadav",   "Voice-only",        5,5,2,3,4,4,4,2],
  ["P069","Swathi Mehta",    "Text-only",         3,2,5,5,4,5,2,5],
  ["P070","Nikhil Joshi",    "Voice with Avatar", 5,5,5,5,4,4,5,3],
  ["P071","Ananya Mishra",   "Voice with Avatar", 4,5,4,4,4,5,5,4],
  ["P072","Sakshi Sharma",   "Voice with Avatar", 5,3,5,4,3,5,5,4],
  ["P073","Swathi Desai",    "Voice with Avatar", 5,3,4,5,2,5,5,3],
  ["P074","Pooja Sharma",    "Voice with Avatar", 5,5,5,5,4,4,5,5],
  ["P075","Rahul Joshi",     "Voice with Avatar", 5,4,3,4,4,5,3,4],
  ["P076","Nandini Nair",    "Voice with Avatar", 5,5,2,5,5,4,2,3],
  ["P077","Arjun Nair",      "Voice with Avatar", 5,3,5,5,5,5,4,4],
  ["P078","Divya Reddy",     "Voice with Avatar", 5,5,3,5,4,3,5,5],
  ["P079","Rohan Chauhan",   "Voice-only",        5,3,5,5,3,5,4,5],
  ["P080","Sai Mishra",      "Voice with Avatar", 4,5,3,4,5,5,4,4],
  ["P081","Akash Singh",     "Voice with Avatar", 5,5,3,3,5,5,4,4],
  ["P082","Neha Mishra",     "Voice with Avatar", 5,5,3,5,5,5,5,5],
  ["P083","Ananya Iyer",     "Voice with Avatar", 4,2,5,3,4,5,5,4],
  ["P084","Sakshi Naidu",    "Voice with Avatar", 5,4,4,5,5,3,5,3],
  ["P085","Vivek Mehta",     "Voice with Avatar", 5,5,3,5,4,4,4,3],
  ["P086","Tanvi Mehta",     "Voice with Avatar", 4,5,3,5,4,5,3,5],
  ["P087","Nandini Verma",   "Voice-only",        3,1,5,4,4,5,2,5],
  ["P088","Manav Kulkarni",  "Text-only",         5,5,2,4,5,4,5,5],
  ["P089","Sakshi Kulkarni", "Voice with Avatar", 5,4,5,5,5,4,4,4],
  ["P090","Rahul Nair",      "Voice with Avatar", 5,3,5,5,5,3,4,4],
  ["P091","Meera Reddy",     "Voice with Avatar", 5,2,5,5,5,3,5,4],
  ["P092","Yash Sharma",     "Voice-only",        4,5,3,5,2,5,4,4],
  ["P093","Anjali Mishra",   "Voice with Avatar", 5,4,5,5,5,5,4,4],
  ["P094","Meera Pillai",    "Voice with Avatar", 4,4,4,4,4,4,5,5],
  ["P095","Meera Sharma",    "Voice with Avatar", 5,4,5,5,5,5,5,5],
  ["P096","Sai Patel",       "Voice with Avatar", 5,3,4,5,5,4,4,4],
  ["P097","Aditya Desai",    "Voice with Avatar", 5,3,5,5,5,5,5,5],
  ["P098","Sai Yadav",       "Voice with Avatar", 4,4,5,5,5,4,3,5],
  ["P099","Priya Iyer",      "Voice with Avatar", 4,4,5,3,5,4,4,5],
  ["P100","Pooja Mehta",     "Voice with Avatar", 4,3,4,5,3,4,4,5],
  ["P101","Tanvi Singh",     "Voice with Avatar", 5,3,5,5,4,3,5,4],
  ["P102","Divya Pillai",    "Voice with Avatar", 4,5,4,5,4,4,3,5],
  ["P103","Neha Nair",       "Voice with Avatar", 3,5,3,5,1,4,4,5],
  ["P104","Neha Shah",       "Voice with Avatar", 5,5,4,5,5,5,4,2],
  ["P105","Ishita Kumar",    "Voice with Avatar", 4,2,5,5,5,4,4,5],
  ["P106","Karthik Shah",    "Voice-only",        5,4,3,4,4,5,2,3],
  ["P107","Dhruv Shah",      "Voice with Avatar", 5,5,4,5,5,3,4,5],
  ["P108","Pranav Kulkarni", "Voice with Avatar", 4,5,4,4,3,5,5,4],
  ["P109","Arjun Verma",     "Voice with Avatar", 3,4,5,5,4,3,5,5],
  ["P110","Priya Mehta",     "Voice with Avatar", 5,5,3,4,5,5,4,4],
  ["P111","Abhishek Singh",  "Voice with Avatar", 5,4,5,5,4,5,1,3],
  ["P112","Vivek Gupta",     "Voice with Avatar", 5,4,5,3,5,4,4,4],
  ["P113","Aditi Kulkarni",  "Voice with Avatar", 5,5,3,4,5,4,3,4],
  ["P114","Priya Reddy",     "Voice with Avatar", 5,3,5,4,5,2,3,4],
  ["P115","Abhishek Mishra", "Voice-only",        3,2,5,4,5,5,4,5],
  ["P116","Karthik Patel",   "Voice with Avatar", 5,4,5,2,5,5,5,3],
  ["P117","Tanvi Sharma",    "Voice with Avatar", 5,5,4,5,3,4,4,4],
];

// ─── Build documents ──────────────────────────────────────────────────────────

const PILOT_DATE = new Date('2026-06-01T00:00:00.000Z');

const documents = RAW.map(([pid, name, modality, q2, q3, q4, q5, q6, q7, q8, q9]) => {
  const ratings = { q2, q3, q4, q5, q6, q7, q8, q9 };
  const scores  = computeScores(ratings);
  return {
    participantId:   pid,
    participantName: name,
    modality,
    ratings,
    scores,
    comments: '',
    source:   'synthetic_pilot_v1',
    createdAt: PILOT_DATE,
    updatedAt: PILOT_DATE,
  };
});

// ─── Seed ─────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('[Seed] Connecting to MongoDB…');

  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  });

  console.log(`[Seed] Connected: ${mongoose.connection.host} | DB: ${mongoose.connection.name}`);

  // Check for existing pilot data so the script is idempotent
  const existing = await Feedback.countDocuments({ source: 'synthetic_pilot_v1' });
  if (existing > 0) {
    console.log(`[Seed] Found ${existing} existing pilot documents — skipping insert.`);
    console.log('[Seed] To re-seed, delete documents where source="synthetic_pilot_v1" first.');
    await mongoose.disconnect();
    return;
  }

  // insertMany with ordered:false so one bad doc doesn't abort the batch
  const result = await Feedback.insertMany(documents, {
    ordered: false,
    // Bypass the pre-save hook (scores are already computed above).
    // timestamps: false keeps our manually set createdAt/updatedAt.
  });

  console.log(`[Seed] ✓ Inserted ${result.length} pilot documents into "feedback" collection.`);

  // ── Verification: print per-modality counts and mean composites ───────────
  const pipeline = [
    { $match: { source: 'synthetic_pilot_v1' } },
    {
      $group: {
        _id: '$modality',
        n: { $sum: 1 },
        avg_usability:               { $avg: '$scores.usability' },
        avg_empathy_social_presence: { $avg: '$scores.empathy_social_presence' },
        avg_stigma_reduction:        { $avg: '$scores.stigma_reduction' },
        avg_help_seeking_intention:  { $avg: '$scores.help_seeking_intention' },
      },
    },
    { $sort: { n: -1 } },
  ];

  const stats = await Feedback.aggregate(pipeline);

  console.log('\n[Seed] ── Verification: per-modality averages ─────────────────────────────');
  console.log(
    'Modality'.padEnd(22),
    'N'.padEnd(5),
    'Usability'.padEnd(12),
    'Empathy+SP'.padEnd(12),
    'Stigma'.padEnd(10),
    'HelpIntent',
  );
  console.log('─'.repeat(78));

  for (const row of stats) {
    const fmt = (v) => (v != null ? v.toFixed(2) : 'N/A').padEnd(12);
    console.log(
      String(row._id).padEnd(22),
      String(row.n).padEnd(5),
      fmt(row.avg_usability),
      fmt(row.avg_empathy_social_presence),
      fmt(row.avg_stigma_reduction),
      fmt(row.avg_help_seeking_intention),
    );
  }

  const total = stats.reduce((s, r) => s + r.n, 0);
  console.log('─'.repeat(78));
  console.log(`Total: ${total} documents`);
  console.log('\n[Seed] Done.\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Fatal error:', err.message);
  mongoose.disconnect().finally(() => process.exit(1));
});
