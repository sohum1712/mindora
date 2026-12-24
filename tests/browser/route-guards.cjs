// Browser tests (puppeteer-core + any Chromium/Edge). Run against a production build served by `vite preview`.
// Env: BROWSER_PATH, WEB_URL (default http://localhost:4173), API_URL. Needs the API running with the demo accounts.
const puppeteer = require('puppeteer-core');
const WEB = process.env.WEB_URL || 'http://localhost:4173';
const API = process.env.API_URL || 'http://localhost:3001/api';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (n, c, i) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : i); };

(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: 'new', args: ['--no-sandbox'] });
  const path = (p) => new URL(p.url()).pathname;

  // Guests are sent to /login from every protected route
  const guest = await (await browser.createBrowserContext()).newPage();
  for (const r of ['/dashboard', '/profile', '/settings', '/community', '/chats', '/resources', '/student/sessions', '/sessions', '/feedback/analytics', '/call/abc', '/session']) {
    await guest.goto(WEB + r, { waitUntil: 'networkidle2' }); await sleep(500);
    ok(`guest ${r} -> /login`, path(guest) === '/login', path(guest));
  }

  // Tokenless / invalid-token sessions are locked out
  const ctx = await browser.createBrowserContext(); const p = await ctx.newPage();
  await p.goto(WEB + '/login', { waitUntil: 'networkidle2' });
  await p.evaluate(() => { localStorage.setItem('user', JSON.stringify({ fullName: 'x', email: 'x@x.io', _id: '1' })); localStorage.setItem('userType', 'student'); localStorage.removeItem('authToken'); });
  await p.goto(WEB + '/dashboard', { waitUntil: 'networkidle2' });
  ok('stored user without a token cannot open /dashboard', path(p) === '/login', path(p));
  await p.evaluate(() => localStorage.setItem('authToken', 'bad.token.here'));
  await p.goto(WEB + '/community', { waitUntil: 'networkidle2' }); await sleep(2000);
  ok('invalid token is signed out and sent to /login', path(p) === '/login' && await p.evaluate(() => !localStorage.getItem('authToken')), p.url());

  // Role isolation + refresh/deep links
  const login = async (role) => { const d = await (await fetch(`${API}/login/${role}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: `${role}.demo@mindora.app`, password: 'Demo@1234' }) })).json(); return { token: d.token, user: { fullName: d.user.fullName, email: d.user.email, _id: d.user._id }, role }; };
  for (const [role, blocked] of [['student', ['/sessions', '/feedback/analytics']], ['counsellor', ['/student/sessions', '/booking']]]) {
    const s = await login(role);
    const page = await (await browser.createBrowserContext()).newPage();
    await page.evaluateOnNewDocument((x) => { localStorage.setItem('user', JSON.stringify(x.user)); localStorage.setItem('userType', x.role); localStorage.setItem('authToken', x.token); }, s);
    for (const r of blocked) { await page.goto(WEB + r, { waitUntil: 'networkidle2' }); await sleep(400); ok(`${role} cannot open ${r} (sent to /dashboard)`, path(page) === '/dashboard', path(page)); }
    await page.goto(WEB + '/community', { waitUntil: 'networkidle2' }); await page.reload({ waitUntil: 'networkidle2' }); await sleep(600);
    ok(`${role}: refresh on a deep link keeps the page`, path(page) === '/community', path(page));
  }
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
