# Mindora — Pre-deployment audit report

Audit performed on the working tree (uncommitted changes). Every result below was produced by a command or test that was
actually run in this session; anything that could not be run is marked **NOT TESTED**. No secret values appear in this report.

Status key: **PASS** verified · **FIXED** found and resolved · **FAIL** unresolved · **NOT TESTED** could not verify · **NEEDS APPROVAL** needs your decision

## 1 · Technology stack (inspected, not assumed)

| Layer | Stack |
|---|---|
| Web | React 18, TypeScript 5, Vite 5, Tailwind 3, shadcn/Radix UI, framer-motion, axios, react-router 7 |
| API | Node 24 (≥18 supported), Express 4, Mongoose 9, JWT (`jsonwebtoken`), bcryptjs, helmet, compression, express-rate-limit |
| Database | MongoDB Atlas (Mongoose models; no SQL / Supabase) |
| External services | Google Gemini (chat), Tavus (AI avatar), Jitsi (video call iframe) |
| Background jobs / cron / file uploads / object storage | **None exist** (verified: no job runners, no upload endpoints, no storage SDKs) |

## 2 · Architecture

Browser (React SPA) → Express API (`/api/*`, JWT auth, role guards) → MongoDB Atlas. The API proxies Tavus (avatar) and Gemini
(chat). Chat was merged from a separate :5001 service into the main API (`POST /api/chat`) so there is one backend to deploy;
`server/chatbot.js` remains as an optional standalone wrapper.

## 3 · Demo login verification — **PASS**

* Demo accounts were **not removed, modified or recreated**; `npm run seed:demo` only creates them if missing.
* Verified after all changes: API login for student and counsellor (200 + token, password hash never returned) in development **and** in a real
  `NODE_ENV=production` process; UI login → dashboard → nav links → logout → locked again, for both roles (headless browser, 18 checks).
* The "Fill demo credentials" button exists only in development builds (`import.meta.env.DEV`).
* **NEEDS APPROVAL / reported, not changed:** the demo password is written in `README.md` (added earlier at your request). If the repository
  will be public, move it to a private note or restrict the demo accounts' write access. I did not remove it, per your rule.

## 4 · Frontend audit

| Check | Result |
|---|---|
| Routes (21 defined) & every internal link target exists | **PASS** (static cross-check of every `to=`/`navigate()`) |
| Console errors / uncaught exceptions on 30 pages × 3 viewports (guest, student, counsellor; 1440/768/375 px) on the production build | **PASS** — only expected external errors (see Tavus below) |
| Horizontal overflow / broken images / empty pages | **PASS** — none at 375, 768 or 1440 px |
| Protected routes redirect guests to `/login` (11 routes); wrong-role access redirects to `/dashboard`; deep-link refresh keeps the page | **PASS** (19 checks) |
| Expired / invalid token → signed out + `/login?expired=1` | **PASS** |
| Login/logout, validation messages, wrong-password message | **PASS** |
| Dead buttons / `href="#"` links | **PASS** — 0 dead links; 5 unlabeled icon-only buttons (Radix switches) **FIXED** with `aria-label` |
| Password reset / forgot password | **NOT IMPLEMENTED** in the product (no endpoint, no UI). Needs an email provider — out of scope without your approval |
| Empty/loading/error states | **PASS** on audited pages (spinners, "no data" cards, error boxes with retry) |
| ESLint | 23 errors → **FIXED** (0 errors; 31 `any` warnings remain, non-blocking) |
| TypeScript | **PASS** (0 errors) |

**Tavus (AI avatar):** `/session` returns a 503 in this environment because the Tavus account reports it has **used all conversation minutes**
(upstream HTTP 402). That is a billing action for you. The app now shows a generic "temporarily unavailable" message (no billing details leak to users).

## 5 · Backend / API audit

* 15 route modules inspected; every private route requires a JWT and is role-checked server-side (not only in the UI) — **PASS** (`npm run test:security` 30/30, `npm run test:e2e` 88/88).
* **FIXED — critical access-control flaw (Tavus):** conversations were tracked in one global variable; any logged-in user could list **every**
  conversation on the Tavus account, end anyone's conversation, and creating one ended another user's. Replaced with per-user tracking
  (`routes/tavus.js`), removed the list-all endpoint, and the browser no longer ends "all active conversations" before starting one.
* **FIXED:** public replica endpoint returned the whole upstream object; now returns 5 fields.
* **FIXED:** Mongoose 9 upgrade broke `pre('save')` hooks that called `next()` (signup would have crashed) — hooks updated, covered by e2e.
* **FIXED:** unknown `/api/*` paths returned an HTML page; now JSON 404. Malformed JSON → 400, oversized body → 413.
* **FIXED:** login limiter counted successful logins; now only failures (10 / 15 min / IP).
* **FIXED:** missing `trust proxy` support — behind a proxy every visitor shared one rate-limit bucket. `TRUST_PROXY` added.
* Added: `compression`, `x-powered-by` removed, `/api/health` (liveness) and `/api/health/ready` (DB readiness), graceful SIGTERM shutdown, unhandled-rejection logging.
* Chat endpoint is intentionally public (landing page) → limited to 15 msgs/min/IP, 2 000 chars, history capped. Residual risk: quota abuse via many IPs. **Recommendation:** put Cloudflare/WAF rate limiting in front.
* File uploads: none exist. Third-party calls: Gemini and Tavus keys are server-side only — **PASS**.

## 6 · Database audit (read-only `db:audit`) — **PASS**

* MongoDB Atlas, database `zeoai`, 11 collections, all declared indexes present (incl. unique email on students/counsellors, booking/message/notification indexes).
* 0 duplicate emails, 0 plaintext passwords, 0 orphaned bookings/messages, 0 double-booked slots.
* Pool/timeouts configured (`maxPoolSize 10`, `serverSelectionTimeoutMS 12 000`); production now retries the connection indefinitely instead of giving up after 5 tries.
* No destructive operation was run against real data; tests create a temporary student and delete only their own records. Demo data untouched.
* **Backups: NOT TESTED / manual.** Atlas free tier has none. See DEPLOYMENT.md §2.
* Not applicable: Supabase/RLS, SQL migrations, foreign keys (MongoDB references are validated in code and audited by the script above).
* Observed once: a transient `getaddrinfo ENOTFOUND` for an Atlas shard host during a script run (resolver flake; immediate retry succeeded). The app's custom DNS servers only affect SRV lookups, so a flaky local resolver can still cause rare connection failures. Retry logic covers it.

## 7 · Security audit

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | Tavus conversation IDOR / cross-user DoS (above) | Critical | **FIXED** |
| 2 | Dependencies: server prod audit had 13 vulns (2 critical: MongoDB driver SRV/timeout advisories); client prod audit 23 (1 critical, 16 high) | Critical | **FIXED → 0 vulnerabilities** in production dependencies for both (Mongoose 8→9, react-router 6→7, unused libraries removed, `npm audit fix`) |
| 3 | Remaining audit items are **dev-only** (vitest, vite's esbuild, tailwind typography): not shipped to users. Vite dev server now binds to `localhost` (was all interfaces) | Moderate | **FIXED / accepted** |
| 4 | Real secrets were committed earlier (**in git history**: Tavus key, Atlas credentials) and one Gemini key was pasted in chat | High | **NEEDS APPROVAL** — rotate all three now; rewriting history (`git filter-repo`) is destructive and needs your OK. Working tree and tracked files contain **no** secrets (scanned) |
| 5 | `.env` files are git-ignored and untracked; `.env.example` files have placeholders only | — | **PASS** |
| 6 | NoSQL operator injection (login/signup/queries), regex DoS in search, tampered / expired / `alg=none` / wrong-role JWTs | — | **PASS** (tested) |
| 7 | XSS: no `dangerouslySetInnerHTML` with user data; React escapes output; chat rendering only turns `**bold**` into `<strong>` nodes | — | **PASS** (code review) |
| 8 | CSRF: auth uses `Authorization: Bearer` (not cookies) → not applicable | — | **PASS** |
| 9 | JWT stored in `localStorage` (XSS-exfiltratable). Acceptable for this app; mitigation would be httpOnly cookies + CSRF protection | Low | **Reported** (architecture change, not made) |
| 10 | CORS: dev allows localhost/LAN only; production allows only `CORS_ORIGINS`; foreign origins get no grant | — | **PASS** (tested in a real production-mode process) |
| 11 | Security headers (helmet) present; `X-Powered-By` hidden. nginx config adds frame/nosniff/referrer headers | — | **PASS** / config provided |
| 12 | No CSP set on the static site (Jitsi iframe, Google Fonts none, inline styles used by Tailwind) | Low | **Reported** — add after testing in staging |
| 13 | Jitsi call room is public infrastructure; room names are unguessable but anyone with a link can join; user display name is sent to Jitsi | Medium | **Reported** — use JWT-secured self-hosted Jitsi or another provider for real clinical use |
| 14 | Debug output: `err.message` returned only when `NODE_ENV=development` | — | **PASS** |
| 15 | Secrets required at startup in production (`JWT_SECRET`, `MONGODB_URI`, Tavus keys) | — | **PASS** (verified it refuses to start) |

## 8 · Bugs found and fixed (summary)

Tavus access control · Mongoose 9 hooks · JSON 404 for unknown API routes · login rate-limit counting · missing trust-proxy · client dev-URL fallbacks
(production build now defaults to same-origin `/api`) · chat on a separate service (merged) · dead WebSocket to an invented Tavus URL removed ·
client "end all conversations" behaviour removed · unlabeled switches · 3 lint errors · 10 unused/vulnerable client packages removed ·
2 unused server packages removed · `concurrently` moved to devDependencies · stale `i18n` stub removed · leftover branded images removed.

## 9 · Dependencies

* Removed after verifying no import anywhere (source, CSS, config): `three`, `@react-three/fiber`, `@react-three/drei`, `@tavus/cvi-ui`, `zod`,
  `@hookform/resolvers`, `@headlessui/react`, `i18next`, `react-i18next`, `@types/react-i18next` (client); `mongodb`, `node-fetch` (server).
  Kept `@fontsource-variable/plus-jakarta-sans` (depcheck false positive — imported from CSS) and `react-hook-form` (used by `ui/form.tsx`).
* Added: `vitest` (v2, compatible with Vite 5), `puppeteer-core`, `compression`.
* `npm audit --omit=dev`: server **0**, client **0**, root **0**.

## 10 · Tests (all actually executed)

| Suite | Command | Result |
|---|---|---|
| Security & platform (API) | `npm run test:security` | **30 / 30 PASS** |
| API end-to-end against the real DB | `npm run test:e2e` | **88 / 88 PASS** |
| Client unit tests | `npm --prefix client run test` | **22 / 22 PASS** |
| Browser: login / logout / nav links / error messages (both roles) | `tests/browser/ui-flows.cjs` | **18 / 18 PASS** |
| Browser: route guards, role isolation, refresh | `tests/browser/route-guards.cjs` | **19 / 19 PASS** |
| Browser: 30 pages × 3 viewports sweep (console, overflow, images, links) | `tests/browser/route-sweep.cjs` | **90 / 90 pages rendered, 0 overflow, 0 broken images, 0 dead links.** Only finding: `/session` logs the Tavus 503 (account out of minutes) |
| TypeScript / ESLint | `npm --prefix client run typecheck` / `eslint src` | 0 errors |
| Production-mode server smoke test | `NODE_ENV=production …` | **PASS** (health, readiness, CORS, demo login, no leaks) |
| Docker image build | — | **NOT TESTED** (Docker not installed here) |
| Real deployment | — | **NOT DONE** (needs your approval and accounts) |

Not covered: component tests (no React Testing Library suite), load testing, accessibility audit beyond labels, Safari/Firefox.

## 11 · Build & performance

* Production build: **PASS**, no warnings, 0 type errors.
* Bundle: single 1 194 kB script **→ route-split**: entry ≈ 137 kB + vendor chunks (react 40 kB, framer-motion 116 kB, ui/icons/axios 301 kB); pages load on demand
  (largest page chunk: feedback analytics 382 kB, counsellors only). First-load JS roughly halved. Hashed assets are cacheable forever (nginx/Vercel configs).
* API: health ≈ 1–2 ms; list endpoints sub-50 ms on a warm connection (single Atlas region). `compression` enabled. All hot queries are indexed.
* Not optimised (low value): image assets (only the logo SVG remains), React Query is installed but barely used.

## 12 · Deployment readiness

* Added: `server/Dockerfile`, `client/Dockerfile` (+ `nginx.conf`), `docker-compose.yml`, `.dockerignore`s, `render.yaml`, `client/vercel.json`,
  `client/public/_redirects`, `DEPLOYMENT.md`, complete `.env.example` files, health + readiness endpoints, production config validation.
* No localhost URLs remain in production paths: the client now defaults to same-origin `/api` in production builds; remaining `localhost` strings are
  development defaults and the dev-only CORS pattern.
* Hosting changes were **not** made — recommendations only (Vercel/Netlify/Cloudflare Pages for web, Render/Railway or Docker for API, Atlas for DB).

## 13 · Required environment variables (names only)

API: `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS`, `TRUST_PROXY`, `TAVUS_API_KEY`, `TAVUS_REPLICA_ID`, `GEMINI_API_KEY`
(+ optional `JWT_EXPIRES_IN`, `GEMINI_MODEL`, `GEMINI_API_VERSION`, `TAVUS_API_URL`, `TAVUS_DEFAULT_PERSONA_ID`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `PORT`).
Web (build-time): `VITE_API_BASE_URL` (optional), `VITE_TAVUS_REPLICA_ID` (optional).

## 14 · Remaining manual tasks

1. **Rotate** the Tavus key, the Atlas database password and the Gemini key (all were exposed), and set a **new** production `JWT_SECRET`. — *you*
2. **Tavus billing:** add minutes or the avatar will keep showing "temporarily unavailable". — *you*
3. Decide whether to rewrite git history to purge old secrets (**NEEDS APPROVAL**) and whether the demo password should stay in `README.md`.
4. Enable Atlas backups (paid tier) or schedule `mongodump`; test a restore.
5. Build the Docker images once and fix anything environment-specific (**NOT TESTED**).
6. Add a password-reset flow (needs an email provider) if required for launch.
7. Review the Jitsi privacy trade-off before real counselling use; consider a CSP; consider httpOnly cookies.
8. Commit the changes (nothing is committed yet — ~130 changed/added/removed files).

## 15 · Files modified (grouped)

* **Server:** `server.js`, `config.js`, `chatbot.js`, `db/connection.js`, `package.json`, `.env.example`; new `routes/tavus.js`, `routes/chat.js`, `scripts/security-test.js`, `scripts/db-audit.js`, `scripts/seedDemoUsers.js`; models `Student.js`, `Counsellor.js`, `Feedback.js`; `routes/login.js`.
* **Client:** `App.tsx` (lazy routes), `config/index.ts`, `vite.config.ts`, `utils/api.ts`, `services/api/tavus.ts`, `contexts/TavusContext.tsx`, `pages/Landing.tsx`, `pages/Settings.tsx`, `pages/Community.tsx`, `components/Navigation.tsx`, `components/ui/{command,textarea}.tsx`, `eslint.config.js`, `package.json`, `.env.example`; new `utils/__tests__/*`, Dockerfile, nginx.conf, vercel.json, `_redirects`; removed `i18n.ts`.
* **Root:** `package.json`, `docker-compose.yml`, `render.yaml`, `.dockerignore`, `README.md`, `DEPLOYMENT.md`, `AUDIT_REPORT.md`, `tests/browser/*`.
* **Not touched:** your real `.env` files, demo accounts, database contents.

## 16 · Final deployment-readiness score

**78 / 100** — based on evidence:

| Area | Score | Evidence |
|---|---|---|
| Functionality & tests | 19 / 20 | 177 automated checks pass; no component tests |
| Security | 17 / 25 | Critical IDOR fixed, 0 prod vulns, injection/JWT tests pass; **−8** for secrets still in git history + exposed keys awaiting rotation (manual) |
| Database | 9 / 10 | Clean audit; backups not set up |
| Build & performance | 9 / 10 | Clean build, code-split |
| Deployment config | 7 / 10 | Configs written, Docker/real deploy **not tested** |
| External dependencies | 4 / 10 | Tavus out of minutes (blocks the avatar); Jitsi privacy caveat |
| Docs & operability | 9 / 10 | README, DEPLOYMENT, health checks, env docs |
| Product edge cases | 4 / 5 | guards, validation and error states verified; no password-reset flow |

**Verdict:** safe to deploy to a staging environment now. Before a public production launch: rotate the exposed keys, top up Tavus,
enable DB backups, and decide on the open approval items.
