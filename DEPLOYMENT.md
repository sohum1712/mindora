# Deploying Mindora

Mindora is two pieces plus a database:

| Piece | Tech | Needs |
|---|---|---|
| **Web** | Static React build (`client/dist`) | Any static host / CDN, SPA fallback to `index.html` |
| **API** | Node 18+ / Express (`server/`) | A Node host (or container), reachable over HTTPS, `GET /api/health` for health checks |
| **Database** | MongoDB | MongoDB Atlas (already used). No other storage, queues or cron jobs are needed |

> Nothing in this repository deploys automatically, and nothing here has been deployed. Hosting choices below are
> recommendations — pick one and create the accounts yourself.

## Recommended setup

| Layer | Recommendation | Why |
|---|---|---|
| Web | **Vercel**, **Netlify** or **Cloudflare Pages** (config included: `client/vercel.json`, `client/public/_redirects`) | Free tier, global CDN, SPA rewrites |
| API | **Render** or **Railway** web service (blueprint: `render.yaml`), or the Docker image | Long-lived Node process, health checks, env var UI |
| Database | **MongoDB Atlas** (existing cluster) | Already configured; use a paid tier (M10+) for continuous backups |
| Single-box alternative | **Docker Compose** on a VPS (`docker-compose.yml`) | Web + API behind one nginx, same origin, no CORS |

## 1 · Environment variables

Names only — values live in your host's secret manager, never in Git.

### API (`server/`)
| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | ✅ | `production` (strict CORS, secrets enforced) |
| `MONGODB_URI` | ✅ | Atlas connection string |
| `JWT_SECRET` | ✅ | ≥ 48 random bytes. **Use a new value for production** |
| `CORS_ORIGINS` | ✅ when web and API are on different origins | e.g. `https://app.example.com` (comma-separated) |
| `TRUST_PROXY` | ✅ behind any proxy/load balancer | `1` |
| `TAVUS_API_KEY`, `TAVUS_REPLICA_ID` | ✅ (enforced) | Avatar. Optional `TAVUS_API_URL`, `TAVUS_DEFAULT_PERSONA_ID` |
| `GEMINI_API_KEY` | for chat helper | `GEMINI_MODEL`, `GEMINI_API_VERSION` optional |
| `JWT_EXPIRES_IN`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `PORT` | optional | defaults in `server/.env.example` |

### Web (`client/`, build-time, public)
| Variable | Notes |
|---|---|
| `VITE_API_BASE_URL` | Leave unset to use same-origin `/api` (Docker/nginx or a platform rewrite). Otherwise `https://api.example.com/api` |
| `VITE_TAVUS_REPLICA_ID` | Public replica id (optional) |

The browser bundle only ever receives these public values. Tavus/Gemini/JWT/Mongo secrets stay on the API.

## 2 · Database (MongoDB Atlas)

1. **Network Access:** allow your API host's outbound IPs (or `0.0.0.0/0` only if you cannot pin them — then rely on strong credentials).
2. **User:** create a least-privilege user (`readWrite` on the app database), not an Atlas admin.
3. **Indexes:** Mongoose creates them on first start (`npm --prefix server run db:audit` verifies them).
4. **Backups:** M0/M2 have no continuous backup. Use an M10+ cluster (Cloud Backup / point-in-time restore) or schedule
   `mongodump --uri "$MONGODB_URI" --gzip --archive=backup.gz` to storage you control. Test a restore at least once.
5. **Demo accounts:** `npm run seed:demo` (idempotent — it never overwrites or deletes existing accounts).

There are no SQL migrations; schema changes are additive Mongoose changes. Do not run destructive scripts against production data.

## 3a · Docker Compose (single host)

```bash
cp server/.env.example server/.env      # fill in MONGODB_URI, JWT_SECRET, TAVUS_*, GEMINI_API_KEY
docker compose up --build -d
# web:  http://<host>:8080      api health: http://<host>:8080/api/health
```
nginx serves the SPA, proxies `/api` to the API container (same origin), sets security headers and caches hashed assets.
Put it behind HTTPS (Caddy / Traefik / a cloud load balancer) before exposing it. *(The Docker files were written but not
built in the audit environment — Docker was not installed. Run `docker compose build` once and watch for errors.)*

## 3b · Render (API) + Vercel/Netlify/Cloudflare Pages (web)

**API on Render** (`render.yaml` is a ready blueprint):
- Root dir `server` · build `npm ci --omit=dev` · start `node server.js` · health check path `/api/health`
- Set the env vars above (`NODE_ENV=production`, `TRUST_PROXY=1`, `CORS_ORIGINS=https://<your web origin>`).

**Web on Vercel/Netlify/Cloudflare Pages:**
- Root dir `client` · build `npm run build` · output `dist`
- Set `VITE_API_BASE_URL=https://<your-api-host>/api` **before building** (Vite inlines it at build time).
- SPA fallback is already configured (`vercel.json` / `public/_redirects`); on Cloudflare Pages `_redirects` works too.

Then add the web origin to the API's `CORS_ORIGINS` and redeploy the API.

## 4 · Post-deploy checklist

- [ ] `GET /api/health` → `{"status":"ok"}`; `GET /api/health/ready` → `{"status":"ready","database":"connected"}`
- [ ] Log in with both demo accounts, log out, open a protected URL signed-out → redirected to `/login`
- [ ] Book → accept → message → community post round trip
- [ ] Chat helper replies; **Start session** works (needs Tavus minutes) or shows the friendly "temporarily unavailable" message
- [ ] Browser console is clean; refresh on `/community` (deep link) works
- [ ] HTTPS everywhere; `CORS_ORIGINS` contains only your real origin(s)
- [ ] `JWT_SECRET`, Mongo password, Tavus and Gemini keys are **new** (the old ones appeared in chat/Git history — see AUDIT_REPORT.md)
- [ ] Atlas backups enabled and a restore tested
- [ ] Uptime monitor on `/api/health/ready`

## 5 · Commands

| Task | Command |
|---|---|
| Install everything | `npm run install:all` |
| Develop | `npm run dev` |
| Production build (web) | `VITE_API_BASE_URL=… npm run build` |
| Start API | `NODE_ENV=production node server/server.js` |
| Tests | `npm test` (security + e2e + unit) · `npm run test:browser` |
| DB audit (read-only) | `npm --prefix server run db:audit` |
