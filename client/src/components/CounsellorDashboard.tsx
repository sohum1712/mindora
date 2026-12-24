import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight, BarChart3, CalendarCheck, CalendarDays, Clock, Flame, MessagesSquare, Star, Users,
} from 'lucide-react';
import Navigation from '@/components/Navigation';

type Stats = { totalSessions: number; weekSessions: number; averageRating: number; averageDuration: number; activeDays: number; reviewCount?: number; pendingRequests?: number; upcomingSessions?: number };
const ZERO: Stats = { totalSessions: 0, weekSessions: 0, averageRating: 0, averageDuration: 0, activeDays: 0, pendingRequests: 0, upcomingSessions: 0 };
type Testimonial = { id: string; clientInitials: string; feedback: string; date: string; rating: number };
type RecentSession = { id: string; date: string; duration: number; mood: string; topics: string[] };
type Profile = {
  fullName?: string; email?: string; specialization?: string; qualifications?: string;
  experience?: string; isAvailable?: boolean;
};

type Props = {
  user: Profile | null;
  stats: Stats | null;
  testimonials: Testimonial[];
  sessions: RecentSession[];
  loading?: boolean;
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening';
};

const moodColor: Record<string, string> = {
  Improved: 'bg-[#C6F135]', Better: 'bg-[#C6F135]', Stable: 'bg-[#E4E0FF]',
};

export default function CounsellorDashboard({ user, stats: rawStats, testimonials, sessions, loading }: Props) {
  const stats = rawStats || ZERO;
  const navigate = useNavigate();
  const name = user?.fullName || 'Counsellor';
  const first = name.replace(/^Dr\.?\s+/i, '').split(' ')[0];

  const tiles = [
    { value: stats.pendingRequests ?? 0, label: 'Pending requests', icon: Users, bg: 'bg-[#FFF3C4]', color: 'text-amber-500' },
    { value: stats.upcomingSessions ?? 0, label: 'Upcoming', icon: CalendarCheck, bg: 'bg-[#E4E0FF]', color: 'text-[#7C5CFC]' },
    { value: stats.totalSessions, label: 'Completed', icon: Clock, bg: 'bg-[#FFF3C4]', color: 'text-orange-500' },
    { value: stats.averageRating ? stats.averageRating.toFixed(1) : '–', label: 'Avg. rating', icon: Star, bg: 'bg-[#E4E0FF]', color: 'text-[#7C5CFC]' },
  ];

  const quick = [
    { label: 'Booking requests', text: 'Review and accept student session requests', icon: CalendarDays, to: '/sessions' },
    { label: 'Feedback analytics', text: 'See how each modality performs', icon: BarChart3, to: '/feedback/analytics' },
    { label: 'Community', text: 'Join conversations and support students', icon: MessagesSquare, to: '/community' },
  ];

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="h-24" />
      <main className="mx-auto max-w-7xl px-3 pb-12 sm:px-5">
        <div className="rounded-[2.25rem] bg-[#FBFAFF] p-5 shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-4xl font-extrabold text-[#121214] sm:text-5xl">
                {greeting()}, Dr. {first}!
              </motion.h1>
              <p className="mt-2 flex items-center gap-1 text-[#121214]/60">
                {loading ? 'Loading your overview…' : stats.pendingRequests ? `${stats.pendingRequests} request${stats.pendingRequests > 1 ? 's' : ''} waiting for your reply.` : 'You’re all caught up.'}
                <Flame size={16} className="text-orange-500" fill="#F97316" />
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map(({ value, label, icon: Icon, bg, color }) => (
                <div key={label} className={`m-chip ${bg} flex items-center gap-3 px-4 py-3`}>
                  <Icon className={color} size={28} />
                  <div className="leading-tight">
                    <div className="text-2xl font-extrabold text-[#121214]">{value}</div>
                    <div className="text-xs text-[#121214]/60">{label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
            <div className="space-y-8">
              {/* Profile card */}
              <section>
                <h2 className="mb-3 text-lg font-bold text-[#121214]">Your profile</h2>
                <div className="m-card m-lime-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="grid h-24 w-24 shrink-0 place-items-center rounded-[1.75rem] bg-[#7C5CFC] text-3xl font-extrabold text-white">
                    {name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-2xl font-extrabold text-[#121214]">{name}</div>
                    <div className="text-sm text-[#121214]/70">{user?.specialization}</div>
                    <div className="mt-1 text-xs text-[#121214]/60">{user?.qualifications} · {user?.experience}</div>
                  </div>
                  <span className={`rounded-full border-[1.5px] border-[#121214] px-4 py-1.5 text-sm font-bold ${user?.isAvailable === false ? 'bg-white' : 'bg-[#C6F135]'}`}>
                    {user?.isAvailable === false ? 'Unavailable' : 'Available'}
                  </span>
                </div>
              </section>

              {/* Quick actions */}
              <section>
                <h2 className="mb-3 text-lg font-bold text-[#121214]">Quick actions</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {quick.map(({ label, text, icon: Icon, to }) => (
                    <button
                      key={label}
                      onClick={() => navigate(to)}
                      className="m-card group flex flex-col items-start gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#C6F135]"
                    >
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#C6F135] border-[1.5px] border-[#121214]">
                        <Icon size={20} />
                      </span>
                      <div>
                        <div className="flex items-center gap-1 font-extrabold text-[#121214]">{label} <ArrowUpRight size={14} /></div>
                        <div className="mt-1 text-xs text-[#121214]/60">{text}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Recent sessions */}
              <section>
                <h2 className="mb-3 text-lg font-bold text-[#121214]">Recent sessions</h2>
                <div className="space-y-3">
                  {sessions.length === 0 && <div className="m-card p-5 text-sm text-[#121214]/60">No sessions yet.</div>}
                  {sessions.map((s) => (
                    <div key={s.id} className="m-card flex flex-wrap items-center justify-between gap-3 p-4">
                      <div>
                        <div className="font-bold text-[#121214]">{s.date}{(s as { student?: string }).student ? ` · ${(s as { student?: string }).student}` : ""}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {s.topics.map((t) => (
                            <span key={t} className="rounded-full border border-[#121214]/30 bg-[#ECE8FF] px-2.5 py-0.5 text-xs">{t}</span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-[#121214]/60">{s.duration} min</span>
                        <span className={`rounded-full border-[1.5px] border-[#121214] px-3 py-1 text-xs font-bold ${moodColor[s.mood] || 'bg-white'}`}>{s.mood}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <div className="m-card p-5 shadow-[0_24px_50px_-24px_rgba(60,40,160,0.5)]">
                <h3 className="text-2xl font-extrabold leading-tight text-[#121214]">What students say</h3>
                <div className="mt-4 space-y-4">
                  {testimonials.length === 0 && <p className="text-sm text-[#121214]/60">No feedback yet.</p>}
                  {testimonials.map((t) => (
                    <div key={t.id} className="rounded-2xl border border-[#121214]/15 bg-[#F7F5FF] p-4">
                      <div className="flex items-center justify-between">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#C6F135] text-xs font-extrabold text-[#121214]">{t.clientInitials}</span>
                        <span className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={14} className={i < t.rating ? 'text-amber-400' : 'text-[#121214]/20'} fill={i < t.rating ? '#FBBF24' : 'none'} />
                          ))}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#121214]/75">{t.feedback}</p>
                      <div className="mt-1 text-xs text-[#121214]/40">{t.date}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-6 text-white">
                <h3 className="text-2xl font-extrabold leading-tight">Research pilot<br />feedback</h3>
                <p className="mt-2 max-w-[16rem] text-xs text-white/70">Compare text, voice and avatar sessions on stigma and help-seeking.</p>
                <button onClick={() => navigate('/feedback/analytics')} className="mt-5 rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white hover:bg-black">
                  Open analytics
                </button>
                <div className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 rounded-full bg-white/10" />
                <div className="pointer-events-none absolute -bottom-8 right-10 h-24 w-24 rounded-full bg-[#C6F135]/30" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
