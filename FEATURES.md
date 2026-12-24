# Mindora — feature checklist (student & counsellor)

Status key: ✅ works end-to-end and saved in MongoDB · ⚠️ works, with a limitation noted · ❌ not working

Verified by `npm run test:e2e` in `server/` (88 API checks against the real database) plus manual
browser runs of the booking, community, chat, call-room and availability flows.

## Issues found in the old build (all were mock-only or broken)

| # | Issue | Now |
|---|-------|-----|
| 1 | Appointments, bookings and counsellor lists were hard-coded mock arrays; nothing was saved | ✅ Real `Booking` model, real counsellors from the DB |
| 2 | Counsellor could not accept / decline / reschedule — buttons did nothing | ✅ Accept, decline (with reason), propose new time, cancel, complete |
| 3 | No way to join a session | ✅ `/call/:id` hosted video room, opens 15 min before start |
| 4 | Community posts, likes, comments, follows were local React state | ✅ Persisted: posts, hashtags, likes, comments, follow, trending, search |
| 5 | Chats were a static mock | ✅ Real 1-to-1 messages with unread counts and polling |
| 6 | Profile and Settings did not save anything | ✅ Saved to the account; name changes propagate everywhere |
| 7 | Settings toggles (notifications, privacy, text size) were cosmetic | ✅ Saved per user; text size and reduce-motion apply app-wide |
| 8 | Journal / habits / gratitude lived only in browser localStorage | ✅ Saved to the account (old local data migrates on first load) |
| 9 | Resources a counsellor added vanished on refresh | ✅ Shared with everyone and persisted |
| 10 | Dashboards showed fake numbers | ✅ Real stats from bookings, reviews, moods and check-ins |
| 11 | No notifications | ✅ Bell with unread count (bookings, messages, likes, comments, follows, reviews) |
| 12 | Pages were reachable without logging in | ✅ Route guards by login and by role |
| 13 | `PATCH` was blocked by CORS | ✅ Fixed |
| 14 | Counsellor registration button did nothing; `/signup` went to a 404 | ✅ Fixed (earlier) |
| 15 | Landing page fetched a fake external API; "Watch demo" did nothing | ✅ Removed / scrolls to features |

## Student

| Area | Feature | Status |
|------|---------|--------|
| Account | Sign up (2 steps, validation), log in, session expiry → login | ✅ |
| Dashboard | Real stats, daily check-in streak, mood check-in with history, next appointment, progress bars | ✅ |
| Dashboard | "Talk to Mindora" AI avatar session | ⚠️ needs a valid Tavus key/replica |
| Counsellors | Browse real counsellors, search by name/topic/language, ratings and reviews | ✅ |
| Booking | Pick from the counsellor's real free slots, session type, topics, note | ✅ |
| Booking | Double-booking, past or off-hours slots are rejected | ✅ |
| Appointments | See pending / confirmed / completed / cancelled / declined | ✅ |
| Appointments | Accept or decline a counsellor's proposed new time | ✅ |
| Appointments | Cancel a session | ✅ |
| Appointments | Join session (enabled in the join window) | ✅ |
| Appointments | Rate and review a completed session (once) | ✅ |
| Messages | Message any counsellor or community member; unread badge | ✅ |
| Community | Post, #hashtags, like, comment, delete own post/comment, follow, trending, search, "Following" feed | ✅ |
| Resources | Journal, habit tracker, gratitude list saved to the account | ✅ |
| Profile | View and edit name, phone, bio, location, website, university, department | ✅ |
| Settings | Notifications, privacy, text size, reduce motion — all saved | ✅ |
| Settings | Change password, download my data (JSON), delete account | ✅ |
| Notifications | Bell, mark read / mark all read | ✅ |
| Survey | Feedback form → analytics | ✅ |
| Emergency | Emergency widget and helpline link | ✅ |

## Counsellor

| Area | Feature | Status |
|------|---------|--------|
| Account | Sign up (3 steps with review), log in | ✅ |
| Dashboard | Pending requests, upcoming, completed, average rating — computed from real bookings | ✅ |
| Dashboard | Real reviews ("What students say") and recent sessions | ✅ |
| Bookings | Filter requests / upcoming / completed / cancelled | ✅ |
| Bookings | Accept, decline with reason, propose another time (from own free slots) | ✅ |
| Bookings | Join session, mark completed (once started), cancel | ✅ |
| Bookings | Private session notes, saved | ✅ |
| Bookings | Message the student | ✅ |
| Availability | Working days, hours, session length, "accepting new sessions" — drives the slots students see | ✅ |
| Profile | Edit name, bio, qualifications, specializations, languages, affiliation | ✅ |
| Community | Same as student; counsellor badge on posts | ✅ |
| Resources | Add a resource (shared with everyone, persisted) | ✅ |
| Analytics | Feedback analytics + CSV export (counsellor only) | ✅ |
| Settings | Same as student plus Availability | ✅ |

## Known limitations

- **Video calls** use a hosted Jitsi room (`meet.jit.si`) with an unguessable room name. The user's display name is
  sent to that service so participants can see each other. Swap in your own Jitsi/Daily/Twilio for production.
- **Email / push notifications** are stored as preferences, but only in-app notifications are delivered.
- **Slot times** are generated in the server's timezone (single-region assumption).
- **Counsellor verification** is not automated; the sign-up form says credentials are checked after registration.
- **Gemini chat widget** needs a valid `GEMINI_API_KEY`; **AI avatar** needs a valid Tavus key.
- Dark theme was removed from Settings because the new design is light-only.
