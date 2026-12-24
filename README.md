<h1 align="center">
  <img src="client/public/favicon.svg" alt="" width="44" align="center" />&nbsp;Mindora
</h1>

<p align="center"><b>Emotion-aware mental wellness for students.</b><br/>
An AI companion that notices how you feel · real, verified counsellors · a kind community · daily self-care tools.</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" />
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Node" src="https://img.shields.io/badge/Node-18+-339933?logo=nodedotjs&logoColor=white" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-yellow.svg" />
</p>

<p align="center"><img src="docs/screenshots/01-landing-hero.jpg" alt="Mindora landing page" width="900" /></p>

---

## Table of contents

1. [What is Mindora?](#what-is-mindora)
2. [Screenshots](#screenshots)
3. [Features](#features)
4. [Quick start (5 minutes)](#quick-start-5-minutes)
5. [Demo accounts](#demo-accounts)
6. [User guide](#user-guide)
7. [Configuration](#configuration)
8. [Architecture & project structure](#architecture--project-structure)
9. [API reference](#api-reference)
10. [Testing](#testing)
11. [Troubleshooting](#troubleshooting)
12. [Security notes](#security-notes)
13. [Known limitations](#known-limitations)

---

## What is Mindora?

Student life is stressful and help is often expensive, slow or stigmatised. Mindora combines four things in one place:

| | |
|---|---|
| 🤖 **AI companion** | Text chat (Gemini) and a lifelike avatar (Tavus) that adapts its tone to how you feel, 24/7. |
| 🧑‍⚕️ **Real counsellors** | Book verified counsellors from their real availability, join the call in the app, keep notes. |
| 💬 **Community & messages** | Share, follow, comment and message peers and counsellors. |
| 📈 **Self-care tools** | Daily mood check-ins and streaks, journal, habit tracker and gratitude list — saved to your account. |

There are two roles — **student** and **counsellor** — each with its own dashboard and tools.

---

## Screenshots

### Public pages
| Landing | Role selection |
|---|---|
| ![Landing features](docs/screenshots/02-landing-features.jpg) | ![Role selection](docs/screenshots/03-role-select.jpg) |
| **Log in** (Student / Counsellor switch) | **Validation & error messages** |
| ![Login](docs/screenshots/04-login.jpg) | ![Login validation](docs/screenshots/07-login-validation.jpg) |
| **Student sign-up** (2 steps) | **Counsellor registration** (3 steps) |
| ![Student sign-up](docs/screenshots/05-student-signup.jpg) | ![Counsellor sign-up](docs/screenshots/06-counsellor-signup.jpg) |

### Student
| Dashboard | Appointments |
|---|---|
| ![Student dashboard](docs/screenshots/10-student-dashboard.jpg) | ![Appointments](docs/screenshots/11-student-appointments.jpg) |
| **Find a counsellor** | **Book a session** (real free slots) |
| ![Find a counsellor](docs/screenshots/12-find-counsellor.jpg) | ![Booking dialog](docs/screenshots/13-booking-dialog.jpg) |
| **Community** | **Messages** |
| ![Community](docs/screenshots/14-community.jpg) | ![Messages](docs/screenshots/15-messages.jpg) |
| **Resources** (journal, habits, gratitude) | **Profile** |
| ![Resources](docs/screenshots/16-resources.jpg) | ![Profile](docs/screenshots/17-profile.jpg) |
| **Settings** | **AI chat helper** |
| ![Settings](docs/screenshots/18-settings.jpg) | ![Chatbot](docs/screenshots/19-chatbot.jpg) |

### Counsellor
| Dashboard | Bookings (accept / decline / propose time) |
|---|---|
| ![Counsellor dashboard](docs/screenshots/20-counsellor-dashboard.jpg) | ![Counsellor bookings](docs/screenshots/21-counsellor-bookings.jpg) |
| **Availability settings** | **404 page** |
| ![Availability](docs/screenshots/22-counsellor-availability.jpg) | ![Not found](docs/screenshots/23-not-found.jpg) |

---

## Features

The complete checklist (what works, per role, and the old issues that were fixed) is in **[FEATURES.md](FEATURES.md)**. Highlights:

**Students**
- Sign up, log in, session-expiry handling, show-password and strength meter
- Dashboard with real stats, daily check-in **streak**, **mood** check-in and history
- Search counsellors → book from the counsellor's real free slots → track *pending / confirmed / completed / cancelled*
- Accept or decline a counsellor's proposed new time, cancel, **join the call**, leave a review
- Community: posts with #hashtags, likes, comments, follow, trending, search, "Following" feed
- Messages: real 1-to-1 chat with unread badges · Notification bell
- Journal, habits and gratitude saved to the account · Profile and Settings that actually save
- Download all your data, change password, delete your account

**Counsellors**
- Registration with review step · dashboard with real pending / upcoming / completed / rating figures
- Accept, decline (with reason), propose another time, cancel, mark completed, private session notes
- Availability editor (working days, hours, session length, accepting-new-sessions toggle)
- Add resources that are shared with every user · feedback analytics with CSV export

**Platform**
- JWT auth, bcrypt password hashing, role-based route guards, rate limiting, helmet, input validation on every endpoint
- Gemini chat helper shown only on pages where it's useful (home, dashboard, resources, community, appointments)

---

## Quick start (5 minutes)

### Prerequisites
- **Node.js 18+** and npm
- A **MongoDB** database — the free [MongoDB Atlas](https://www.mongodb.com/atlas) tier works (add your IP under *Network Access*)
- *(Optional)* a **Gemini API key** for the chat helper and a **Tavus API key** for the avatar

### 1 · Install

```powershell
git clone <your-repo-url> mindora
cd mindora
npm run install:all
```

### 2 · Configure

```powershell
copy server\.env.example server\.env
copy client\.env.example client\.env
```

Open `server/.env` and set at least:

```ini
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mindora?retryWrites=true&w=majority
JWT_SECRET=<generate one: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
GEMINI_API_KEY=<your key>          # chat helper
TAVUS_API_KEY=<your key>           # avatar (optional)
TAVUS_REPLICA_ID=<your replica id>
```

### 3 · Create the demo accounts *(optional but handy)*

```powershell
npm run seed:demo
```

### 4 · Run everything with one command

```powershell
npm run dev
```

This starts, together:

| Service | URL | What |
|---|---|---|
| **web** | http://localhost:8080 | React + Vite app |
| **api** | http://localhost:3001/api | Express API incl. the Gemini chat endpoint `POST /api/chat` (liveness `/api/health`, readiness `/api/health/ready`) |

Open **http://localhost:8080** and log in with a [demo account](#demo-accounts).

> **Deploying?** See **[DEPLOYMENT.md](DEPLOYMENT.md)** (Docker, Render/Vercel/Netlify, env checklist). The full pre-deployment audit is in **[AUDIT_REPORT.md](AUDIT_REPORT.md)**.

---

## Demo accounts

Created by `npm run seed:demo` (password for both: **`Demo@1234`**).

| Role | Email | Try this |
|---|---|---|
| 🎓 **Student** | `student.demo@mindora.app` | Book a session, post in Community, message the counsellor |
| 🧑‍⚕️ **Counsellor** | `counsellor.demo@mindora.app` | Accept the request, propose a time, edit availability |

In development the login page also has a **"Fill demo credentials"** button.

**A good 2-minute walkthrough:** log in as the student → *Appointments → Find a counsellor → Book* → log out → log in as the counsellor → *Bookings → Accept* → log back in as the student and watch the status change to **Confirmed**.

---

## User guide

### Student
1. **Sign up** at `/signup/student` (2 steps) or log in at `/login`.
2. **Dashboard** — check in your mood once a day to build a streak; see your next appointment.
3. **Appointments → Find a counsellor → Book** — pick a day and time, the session type and topics, then *Request session*. The counsellor gets a notification.
4. **My sessions** — see status; accept/decline a *proposed new time*; *Cancel*; **Join session** opens 15 minutes before the start; after completion tap **Rate session**.
5. **Community** — post, use `#hashtags`, like and comment; **Follow** people; open **Message** on any post.
6. **Messages** — pick a conversation or press **+** to start one.
7. **Resources** — keep a journal, habits and gratitude list (saved automatically).
8. **Profile / Settings** — edit details, notification and privacy options, text size; change password; download or delete your data.
9. **Chat helper** — the round Mindora button (bottom-right) on supported pages.

### Counsellor
1. **Register** at `/signup/counsellor` (3 steps with a review) and log in.
2. **Settings → Availability** — choose working days, hours and session length. Students can only book inside these slots.
3. **Bookings** — *Requests* tab: **Accept**, **Propose another time** or **Decline** (with a reason). In *Upcoming*, **Join session** (15 min before) and **Mark completed** once it has started. Add **private notes**.
4. **Dashboard** — pending requests, upcoming and completed sessions, average rating and real reviews.
5. **Resources** — add a guide/article/tool that every user will see.
6. **Feedback analytics** — study results by modality, with CSV export.

### Navigation map

```
/                      Landing (public)            /dashboard        Dashboard (student or counsellor)
/role                  Choose a role               /profile          Edit profile
/login                 Login (role switch)         /settings         Settings (+ Availability for counsellors)
/login/student         Student login               /community        Community feed
/login/counsellor      Counsellor login            /chats            Messages  (?to=role:id starts a chat)
/signup/student        Student sign-up             /resources        Journal, habits, guides
/signup/counsellor     Counsellor registration     /session          AI avatar session
/feedback              Research survey (public)    /call/:id         Video call room
                                                    /student/sessions Student appointments (?tab=book)
                                                    /sessions         Counsellor bookings
                                                    /feedback/analytics  Counsellor analytics
```
The logo always returns to the landing page; the profile menu has *Home page*, *My profile*, *Settings* and *Log out*. Signed-out visitors are redirected to `/login`, and a student opening a counsellor page (or vice-versa) is sent to the dashboard.

---

## Configuration

### `server/.env`

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | ✅ | – | MongoDB connection string |
| `JWT_SECRET` | ✅ in production | random per start (dev) | Signs login tokens |
| `JWT_EXPIRES_IN` | | `7d` | Token lifetime |
| `PORT` | | `3001` | API port |
| `TRUST_PROXY` | behind a proxy | – | Number of reverse proxies (`1` on Render/Railway/nginx) so rate limits use the real client IP |
| `CHAT_PORT` | optional | `5001` | Only for the optional standalone chat service |
| `NODE_ENV` | | `development` | `production` tightens CORS and config checks |
| `CORS_ORIGINS` | prod | localhost list | Comma-separated allowed origins. In development any localhost / LAN origin is accepted |
| `GEMINI_API_KEY` | for chat | – | Google AI Studio key |
| `GEMINI_MODEL` | | `gemini-flash-lite-latest` | Fast model alias (the 2.5 models are closed to new keys) |
| `TAVUS_API_KEY`, `TAVUS_REPLICA_ID`, `TAVUS_API_URL` | for avatar | – | Tavus avatar |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | | `900000`, `1500` | API rate limit |

### `client/.env`

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | dev: `http://localhost:3001/api` · prod build: `/api` (same origin) | API location, read at **build** time |
| `VITE_TAVUS_REPLICA_ID` | – | Replica id (public, not a secret) |

> `.env` files are git-ignored. Never commit keys — the Tavus and Gemini keys stay on the **server**.

---

## Architecture & project structure

```mermaid
flowchart LR
  B[Browser · React/Vite :8080] -->|REST + JWT| A[Express API :3001]
  A --> M[(MongoDB Atlas)]
  A -->|avatar sessions| T[Tavus]
  A -->|generateContent| G[Gemini]
  B -.->|call room iframe| J[Jitsi]
```

```
mindora/
├─ package.json              one-command scripts (dev, build, seed:demo, test:e2e)
├─ FEATURES.md               full feature & issue checklist
├─ docs/screenshots/         README images
├─ client/                   React 18 + TypeScript + Tailwind + shadcn/ui
│  └─ src/
│     ├─ pages/              Landing, Login*, *Signup, Dashboard, StudentSessions, CounsellorBookings,
│     │                      Community, Chats, Resources, Profile, Settings, CallRoom, Feedback*, NotFound
│     ├─ components/         Navigation, Logo, ChatWidget, NotificationBell, PageShell, RequireAuth
│     │  ├─ auth/            AuthShell, Field, LoginPanel, Stepper, ServerStatus
│     │  └─ booking/         BookingDialog, SlotPicker, ReviewDialog
│     ├─ hooks/              useAuth, useSyncedState (saves to the account)
│     └─ utils/              api (axios + token), session, validation, format, prefs
└─ server/                   Node + Express + Mongoose
   ├─ server.js              app, CORS, rate limit, Tavus proxy, route mounting
   ├─ routes/chat.js         Gemini chat endpoint (system prompt, history, retries) → POST /api/chat
   ├─ chatbot.js             optional standalone wrapper for the same endpoint
   ├─ middleware/auth.js     JWT + role guards
   ├─ models/                Student, Counsellor, Booking, Post, Follow, Conversation, Message,
   │                         Notification, UserData, SharedResource, Feedback
   ├─ routes/                login, signup, me, counsellors, counsellor, bookings, community,
   │                         messages, notifications, resources, feedback
   ├─ utils/                 password hashing, slot generator, user helpers
   └─ scripts/               e2e-test.js, seedDemoUsers.js, seedPilotData.js
```

**Design system:** ink `#121214`, lavender `#EBE8FF`, lime `#C6F135`, violet `#7C5CFC`, teal `#14B8A6`; Plus Jakarta Sans. Shared panel frame: `PageShell` / `.m-panel`; cards: `.m-card`.

---

## API reference

All routes are under `/api`. 🔒 = requires `Authorization: Bearer <token>`; roles in brackets.

| Area | Endpoint | Notes |
|---|---|---|
| Health | `GET /health` | |
| Auth | `POST /signup/student` · `POST /signup/counsellor` | validated; returns `{ user, token }` |
| | `POST /login/student` · `/login/counsellor` · `/login` | 10 failed attempts / 15 min / IP |
| Me 🔒 | `GET /me` · `PUT /me` | profile + preferences (+ availability for counsellors) |
| | `PUT /me/password` · `DELETE /me` · `GET /me/export` | |
| | `GET/PUT /me/data/:key` | `journal`, `habits`, `gratitudes`, `moods`, `activity` |
| | `POST /me/checkin` · `POST /me/mood` · `GET /me/summary` | streak, mood, dashboard data |
| Counsellors 🔒 | `GET /counsellors?q=` · `GET /counsellors/:id` · `GET /counsellors/:id/slots?days=` | real free slots |
| Bookings 🔒 | `POST /bookings` [student] · `GET /bookings` · `GET /bookings/:id` | |
| | `PATCH /bookings/:id` | `accept` · `decline` · `propose` [counsellor]; `accept-proposal` · `decline-proposal` [student]; `cancel` · `complete` |
| | `GET /bookings/:id/join` · `PATCH /bookings/:id/notes` [counsellor] · `POST /bookings/:id/review` [student] | |
| Community 🔒 | `GET/POST /community/posts` · `DELETE /community/posts/:id` | filters: `feed`, `tag`, `q`, `before` |
| | `POST /community/posts/:id/like` · `…/comments` · `DELETE …/comments/:cid` | |
| | `GET /community/suggestions` · `GET /community/trending` · `POST /community/follow` | |
| Messages 🔒 | `GET /messages/conversations` · `POST /messages/conversations` | find-or-create |
| | `GET/POST /messages/conversations/:id/messages` · `GET /messages/unread-count` | |
| Notifications 🔒 | `GET /notifications` · `POST /notifications/read-all` · `POST /notifications/:id/read` | |
| Resources 🔒 | `GET /resources` · `POST /resources` [counsellor] · `DELETE /resources/:id` | shared with everyone |
| Feedback | `POST /feedback` (public) · `GET /feedback`, `/feedback/analytics`, `/feedback/export.csv` [counsellor] 🔒 | |
| Avatar 🔒 | `GET /tavus/replica` (public) · `POST /tavus/conversation` · … | Tavus proxy |

Chat: `POST /api/chat` (public, 15 messages/min/IP) with `{ message, history? }` → `{ reply }`. Readiness: `GET /api/health/ready`.

---

## Testing

```powershell
npm run test:security   # 30 API security & platform checks (tokens, injection, CORS, headers, demo login)
npm run test:e2e        # 88 API checks against your real database (auth, profile, booking
                        # lifecycle, community, messages, notifications, export/delete)
npm --prefix client run test        # 22 unit tests (validation, formatting, preferences)
npm --prefix client run typecheck   # TypeScript
npm run build                       # production build of the client
npm --prefix server run db:audit    # read-only database audit (indexes, duplicates, orphans)
npm run test:browser    # headless-browser tests: logins, logout, route guards, 90-page console/overflow sweep
                        # (needs Chrome/Edge: set BROWSER_PATH; serve a build with: npm --prefix client run preview -- --port 4173)
```

The API tests use the two demo accounts plus a temporary student they delete afterwards. Run `npm run dev` (or at least the API) first.

---

## Troubleshooting

### "Network error — can't reach the server" when logging in
This means the browser couldn't reach the API. Check in order:

1. **Is the backend running?** Open <http://localhost:3001/api/health> — you should see `{"status":"ok"}`. If not, start everything with `npm run dev` from the project folder. *(The login page now shows a yellow "Can't reach the Mindora server" banner and retries every 5 seconds.)*
2. **Port already in use** (`EADDRINUSE`)? An old server is still running. Stop stray Node processes, then `npm run dev` again.
3. **Wrong API address?** `client/.env` → `VITE_API_BASE_URL` must match where the API listens (default `http://localhost:3001/api`). Restart Vite after changing it.
4. **CORS in production:** add your site origin to `CORS_ORIGINS` in `server/.env`. (In development any localhost/LAN origin is allowed.)
5. **Database not connected?** The API log shows `[MongoDB] ✅ Connected`. If it says *IP not whitelisted*, add your IP in Atlas → *Network Access*. While the DB is down, auth routes return a clear "Database unavailable" message.

### Other issues
| Symptom | Fix |
|---|---|
| `Too many login attempts` | Only *failed* attempts count (10 per 15 min). Wait, or restart the API in development. |
| Chat helper says it can't reach the chat service | API not running, or `GEMINI_API_KEY` invalid. Check <http://localhost:3001/api/health> and the API log. |
| Chat replies are slow / 503 | Gemini demand spike; the proxy retries automatically. Use a lighter `GEMINI_MODEL`. |
| "Start session" fails | Tavus key/replica missing or invalid, or the Tavus account is out of minutes (the API log shows the upstream status, e.g. 402). Users see a generic "temporarily unavailable" message. |
| Blank page after editing files (Windows) | Restart the Vite dev server. |
| Join button disabled | The call room opens **15 minutes before** the start time and closes 30 minutes after the end. |
| `querySrv ENOTFOUND` | DNS issue reaching Atlas; the API already forces Google/Cloudflare DNS — check your internet connection and that the cluster isn't paused. |

---

## Security notes

- Passwords are hashed with **bcrypt**; older plaintext accounts are upgraded on their next login.
- Auth uses signed **JWTs** (7 days by default); every private route is protected and role-checked server-side, not just in the UI.
- Secrets live in git-ignored `.env` files; the Tavus and Gemini keys never reach the browser. **If a key was ever pasted in chat or committed, rotate it.**
- Rate limiting on the API, on login (failed attempts) and on public submissions; `helmet` headers; request-size limits.
- Users can export or permanently delete their data from Settings.
- Mindora is **not** a substitute for emergency or clinical care; the chat helper shares helpline information if someone mentions self-harm.

---

## Known limitations

- **Video calls** use the public **Jitsi** service with an unguessable room name; participants' display names are sent to it. Swap in your own provider for production.
- **Email / push** notification preferences are saved, but only in-app notifications are delivered.
- Slot times use the **server's timezone** (single-region assumption).
- Counsellor **credential verification** is manual — the sign-up form says so.
- The AI avatar needs a valid **Tavus** key; the chat helper needs a valid **Gemini** key.

---

## License

MIT — see [LICENSE](LICENSE) if present, or the badge above.
