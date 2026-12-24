/**
 * Read-only database audit: collections, document counts, indexes, duplicate emails and
 * orphaned references.  Never modifies data.   npm run db:audit
 */
'use strict';
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
// Make sure Mongoose has registered every model so its declared indexes are known
['Student', 'Counsellor', 'Booking', 'Post', 'Follow', 'Conversation', 'Message', 'Notification', 'UserData', 'SharedResource', 'Feedback']
  .forEach((m) => require(`../models/${m}`));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  console.log(`Database: ${db.databaseName}\n`);
  const issues = [];

  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));
  console.log('Collection'.padEnd(20), 'Docs'.padStart(6), '  Indexes (declared in schema vs present)');
  for (const [name, model] of Object.entries(mongoose.models)) {
    const coll = model.collection.collectionName;
    const docs = existing.has(coll) ? await db.collection(coll).countDocuments() : 0;
    const present = existing.has(coll) ? (await db.collection(coll).indexes()).map((i) => i.name) : [];
    const declared = model.schema.indexes().map(([keys, o]) => o?.name || Object.entries(keys).map(([k, v]) => `${k}_${v}`).join('_'));
    const missing = declared.filter((n) => !present.includes(n));
    console.log(coll.padEnd(20), String(docs).padStart(6), ' ', `${present.length} present`, missing.length ? `· MISSING: ${missing.join(', ')}` : '');
    if (missing.length) issues.push(`${coll}: missing index(es) ${missing.join(', ')}`);
    if (!existing.has(coll)) console.log('   (collection not created yet — created on first write)');
  }

  // unique email indexes
  for (const c of ['students', 'counsellors']) {
    const idx = await db.collection(c).indexes();
    const unique = idx.some((i) => i.key.email === 1 && i.unique);
    console.log(`\n${c}: unique email index ${unique ? 'present' : 'MISSING'}`);
    if (!unique) issues.push(`${c}: unique email index missing`);
    const dups = await db.collection(c).aggregate([{ $group: { _id: { $toLower: '$email' }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }]).toArray();
    console.log(`${c}: duplicate emails (case-insensitive): ${dups.length}`);
    if (dups.length) issues.push(`${c}: ${dups.length} duplicate email(s)`);
    const plain = await db.collection(c).countDocuments({ password: { $not: /^\$2[aby]\$/ } });
    console.log(`${c}: accounts still holding a plaintext password: ${plain}`);
    if (plain) issues.push(`${c}: ${plain} plaintext password(s) — they upgrade to bcrypt on next login`);
  }

  // orphaned references
  const ids = async (c) => new Set((await db.collection(c).find({}, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));
  const [students, counsellors] = [await ids('students'), await ids('counsellors')];
  const bookings = await db.collection('bookings').find({}).toArray();
  const orphanB = bookings.filter((b) => !students.has(String(b.student)) || !counsellors.has(String(b.counsellor)));
  console.log(`\nbookings referencing a missing user: ${orphanB.length}`);
  if (orphanB.length) issues.push(`${orphanB.length} orphaned booking(s)`);
  const convIds = await ids('conversations');
  const msgs = await db.collection('messages').find({}, { projection: { conversation: 1 } }).toArray();
  const orphanM = msgs.filter((m) => !convIds.has(String(m.conversation)));
  console.log(`messages whose conversation no longer exists: ${orphanM.length}`);
  if (orphanM.length) issues.push(`${orphanM.length} orphaned message(s)`);

  // overlapping active bookings for the same counsellor
  const active = bookings.filter((b) => ['pending', 'accepted'].includes(b.status)).sort((a, b) => +a.startsAt - +b.startsAt);
  let overlaps = 0;
  const byC = {};
  for (const b of active) { const k = String(b.counsellor); (byC[k] ||= []).push(b); }
  for (const list of Object.values(byC)) for (let i = 1; i < list.length; i++) if (+list[i].startsAt < +list[i - 1].startsAt + list[i - 1].durationMinutes * 60000) overlaps++;
  console.log(`double-booked counsellor slots: ${overlaps}`);
  if (overlaps) issues.push(`${overlaps} double-booked slot(s)`);

  console.log(issues.length ? `\nFindings:\n - ${issues.join('\n - ')}` : '\nNo issues found.');
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
