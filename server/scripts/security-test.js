/**
 * Security & platform checks against a running API (default http://localhost:3001/api).
 *   npm run test:security
 * Uses the demo student account for authenticated checks and never writes data.
 */
'use strict';
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const B = process.env.TEST_API_URL || 'http://localhost:3001/api';
let pass = 0, fail = 0;
const ok = (name, cond, info) => { cond ? pass++ : fail++; console.log(cond ? 'PASS' : 'FAIL', name, cond ? '' : JSON.stringify(info).slice(0, 200)); };
const call = async (method, p, body, token, headers = {}) => {
  const r = await fetch(B + p, { method, headers: { 'content-type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const ct = r.headers.get('content-type') || '';
  return { s: r.status, d: ct.includes('json') ? await r.json() : await r.text(), h: r.headers };
};

(async () => {
  const login = await call('POST', '/login/student', { email: 'student.demo@mindora.app', password: 'Demo@1234' });
  ok('demo student login works', login.s === 200 && login.d.token, login);
  const cLogin = await call('POST', '/login/counsellor', { email: 'counsellor.demo@mindora.app', password: 'Demo@1234' });
  ok('demo counsellor login works', cLogin.s === 200 && cLogin.d.token, cLogin);
  const st = login.d.token, sid = login.d.user._id;

  // platform
  let r = await call('GET', '/health');
  ok('liveness endpoint', r.s === 200 && r.d.status === 'ok', r);
  r = await call('GET', '/health/ready');
  ok('readiness endpoint reports database connected', r.s === 200 && r.d.database === 'connected', r);
  r = await call('GET', '/does-not-exist');
  ok('unknown API route returns JSON 404', r.s === 404 && r.d.message === 'Not found', r);
  ok('security headers set, x-powered-by hidden', r.h.get('x-content-type-options') === 'nosniff' && !r.h.get('x-powered-by'), [...r.h.keys()]);

  // injection
  r = await call('POST', '/login/student', { email: { $ne: null }, password: { $ne: null } });
  ok('NoSQL operator injection in login rejected', r.s === 400 || r.s === 401, r);
  r = await call('POST', '/signup/student', { fullName: 'X Y', email: { $gt: '' }, password: 'Strong@123', consent: true });
  ok('NoSQL operator injection in signup rejected', r.s === 400, r);
  r = await call('GET', '/community/posts?q=' + encodeURIComponent('.*(a+)+$'));
  ok('community search requires login', r.s === 401, r);
  r = await call('GET', '/community/posts?q=' + encodeURIComponent('(a+)+$') + '&tag[$ne]=x', null, st);
  ok('regex / operator-style query params do not crash the API', r.s === 200, r);

  // tokens
  r = await call('GET', '/me', null, st + 'x');
  ok('tampered token rejected', r.s === 401, r);
  r = await call('GET', '/me', null, 'not.a.jwt');
  ok('garbage token rejected', r.s === 401, r);
  const expired = jwt.sign({ id: sid, role: 'student' }, process.env.JWT_SECRET, { expiresIn: -10 });
  r = await call('GET', '/me', null, expired);
  ok('expired token rejected', r.s === 401 && /expired/i.test(r.d.message), r);
  const none = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ id: sid, role: 'student' })).toString('base64url') + '.';
  r = await call('GET', '/me', null, none);
  ok('alg=none token rejected', r.s === 401, r);
  const wrongRole = jwt.sign({ id: sid, role: 'admin' }, process.env.JWT_SECRET);
  r = await call('GET', '/me', null, wrongRole);
  ok('unknown role in a validly signed token rejected', r.s === 401, r);

  // access control
  r = await call('GET', '/feedback', null, st);
  ok('student cannot read feedback data (403)', r.s === 403, r);
  r = await call('GET', '/bookings');
  ok('bookings require login', r.s === 401, r);
  r = await call('GET', '/messages/conversations');
  ok('messages require login', r.s === 401, r);
  r = await call('GET', '/tavus/conversation/active');
  ok('avatar session state requires login', r.s === 401, r);
  r = await call('POST', '/tavus/conversation');
  ok('creating an avatar conversation requires login', r.s === 401, r);
  r = await call('GET', '/tavus/conversations', null, st);
  ok('legacy list-all-conversations endpoint is gone', r.s === 404, r);
  r = await call('POST', '/tavus/conversations/not-mine/end', null, st);
  ok('ending a conversation you do not own is a no-op', r.s === 200 && r.d.ended === false, r);

  // data exposure
  r = await call('GET', '/me', null, st);
  ok('profile never exposes the password hash', r.s === 200 && !('password' in r.d), Object.keys(r.d));
  r = await call('GET', '/counsellors', null, st);
  ok('counsellor list exposes no email or password', !/password|@mindora\.app/.test(JSON.stringify(r.d)), 'leak');
  r = await call('GET', '/community/suggestions', null, st);
  ok('community suggestions expose no email or password', !/password|@mindora\.app/.test(JSON.stringify(r.d)), 'leak');
  r = await call('GET', '/tavus/replica');
  ok('replica endpoint exposes only trimmed fields', r.s !== 200 || (r.d.replica_id && !('training_progress' in r.d)), Object.keys(r.d || {}));

  // limits & CORS
  r = await call('POST', '/feedback', { modality: 'Text-only', ratings: {}, comments: 'x'.repeat(300000) });
  ok('oversized request body rejected (413)', r.s === 413, r.s);
  r = await call('GET', '/health', null, null, { Origin: 'http://evil.example.com' });
  ok('foreign origin gets no CORS grant', r.h.get('access-control-allow-origin') !== 'http://evil.example.com', r.h.get('access-control-allow-origin'));
  r = await call('POST', '/chat', { message: '' });
  ok('chat rejects an empty message', r.s === 400, r);
  r = await call('POST', '/chat', { message: 'x'.repeat(3000) });
  ok('chat rejects an oversized message', r.s === 400, r);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
