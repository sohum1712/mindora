import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, BookOpen, Brain, CalendarCheck, Clock, Flame, HeartPulse, Moon, NotebookPen, Palette, Sparkles, Video, Wind, Zap } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { fmtDate, fmtTime, timeUntil } from '@/utils/format';

export type StudentSummary = {
  streak: number; activeDays: string[]; moods: { score: number; at: string }[]; averageMood: number | null;
  todayMood: { score: number } | null; totalSessions: number; sessionsThisWeek: number; pendingRequests: number;
  nextBooking: { id: string; counsellorName: string; startsAt: string; sessionType: string; durationMinutes: number } | null;
  upcomingCount: number; journalEntries: number; habitsCount: number; gratitudes: number;
};

type Props = {
  name: string; summary: StudentSummary | null; loading: boolean; starting?: boolean;
  onStartSession: () => void; onMood: (score: number) => void;
};

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening'; };
const MOODS = [['😞', 'Rough'], ['😕', 'Low'], ['😐', 'Okay'], ['🙂', 'Good'], ['😄', 'Great']];
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export default function StudentDashboard({ name, summary: s, loading, starting, onStartSession, onMood }: Props) {
  const navigate = useNavigate();
  const first = name.split(' ')[0] || 'there';
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const active = new Set(s?.activeDays || []);

  const tiles = [
    { value: s?.totalSessions ?? 0, label: 'Sessions', icon: Brain, bg: 'bg-[#FFF3C4]', c: 'text-amber-500' },
    { value: s?.averageMood ? `${s.averageMood.toFixed(1)}/5` : '—', label: 'Avg. mood', icon: HeartPulse, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
    { value: s?.streak ?? 0, label: 'Day streak', icon: Flame, bg: 'bg-[#FFF3C4]', c: 'text-orange-500' },
    { value: s?.upcomingCount ?? 0, label: 'Upcoming', icon: CalendarCheck, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
  ];

  const recommended = [
    { kind: 'Resource', title: 'Exam Stress Reset', level: 'Beginner', meta: 'Guide', icon: Wind, to: '/resources' },
    { kind: 'Resource', title: 'Sleep & Wind-down', level: 'Beginner', meta: 'Audio', icon: Moon, to: '/resources' },
    { kind: 'Tool', title: 'Gratitude Journal', level: 'Daily', meta: 'Saved to your account', icon: NotebookPen, to: '/resources' },
    { kind: 'Tool', title: 'Habit Tracker', level: 'Daily', meta: 'Saved to your account', icon: Palette, to: '/resources' },
  ];

  const bars = [
    { label: 'Journal entries', n: s?.journalEntries ?? 0, goal: 10 },
    { label: 'Habits tracked', n: s?.habitsCount ?? 0, goal: 5 },
    { label: 'Gratitude notes', n: s?.gratitudes ?? 0, goal: 10 },
    { label: 'Sessions completed', n: s?.totalSessions ?? 0, goal: 5 },
  ];

  const next = s?.nextBooking;

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="h-24" />
      <main className="mx-auto max-w-7xl px-3 pb-12 sm:px-5">
        <div className="rounded-[2.25rem] bg-[#FBFAFF] p-5 shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-4xl font-extrabold text-[#121214] sm:text-5xl">{greeting()}, {first}!</motion.h1>
              <p className="mt-2 flex items-center gap-1 text-[#121214]/60">
                {loading ? 'Loading your overview…' : s?.sessionsThisWeek ? `${s.sessionsThisWeek} session${s.sessionsThisWeek > 1 ? 's' : ''} this week — nice work.` : 'Small steps every day add up.'}
                <Zap size={16} className="text-[#C6F135]" fill="#C6F135" />
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map(({ value, label, icon: Icon, bg, c }) => (
                <div key={label} className={`m-chip ${bg} flex items-center gap-3 px-4 py-3`}><Icon className={c} size={28} /><div className="leading-tight"><div className="text-2xl font-extrabold text-[#121214]">{value}</div><div className="text-xs text-[#121214]/60">{label}</div></div></div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
            <div className="space-y-8">
              {/* Next appointment or AI companion */}
              <section>
                <h2 className="mb-3 text-lg font-bold text-[#121214]">{next ? 'Your next session' : 'Your AI companion'}</h2>
                <div className="m-card m-lime-panel relative flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="grid h-28 w-28 shrink-0 place-items-center rounded-[2rem] bg-[#7C5CFC]/15">{next ? <Video size={64} className="text-[#7C5CFC]" strokeWidth={1.6} /> : <Brain size={72} className="text-[#7C5CFC]" strokeWidth={1.6} />}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 text-sm text-[#121214]/70"><Sparkles size={14} className="text-[#7C5CFC]" /> {next ? `${next.sessionType} · ${timeUntil(next.startsAt)}` : 'Emotion-aware support, anytime'}</div>
                    <h3 className="text-2xl font-extrabold text-[#121214]">{next ? next.counsellorName : 'Talk it through with Mindora'}</h3>
                    <p className="mt-2 flex items-center gap-2 text-sm text-[#121214]/70">
                      {next ? <><Clock size={14} /> {fmtDate(next.startsAt, { weekday: 'long', day: 'numeric', month: 'short' })} · {fmtTime(next.startsAt)}</> : 'Start a conversation with your avatar companion whenever you need to.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {next && <button onClick={() => navigate('/student/sessions')} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-3 text-sm font-bold hover:bg-[#C6F135]">Details</button>}
                    <button onClick={onStartSession} disabled={starting} className="rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#2a2a31] disabled:opacity-60">{starting ? 'Starting…' : 'Talk to Mindora'}</button>
                  </div>
                </div>
              </section>

              {/* Mood */}
              <section>
                <h2 className="mb-3 text-lg font-bold text-[#121214]">How are you feeling today?</h2>
                <div className="m-card p-5">
                  <div className="flex flex-wrap gap-3">
                    {MOODS.map(([emoji, label], i) => {
                      const sel = s?.todayMood?.score === i + 1;
                      return (
                        <button key={label} onClick={() => onMood(i + 1)} aria-pressed={sel} className={`flex w-20 flex-col items-center gap-1 rounded-2xl border-[1.5px] border-[#121214] px-2 py-3 transition hover:-translate-y-0.5 ${sel ? 'bg-[#C6F135]' : 'bg-white hover:bg-[#F3F0FF]'}`}>
                          <span className="text-3xl">{emoji}</span><span className="text-xs font-bold">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {s && s.moods.length > 0 && (
                    <div className="mt-5">
                      <div className="mb-2 text-xs font-bold uppercase text-[#121214]/50">Recent check-ins</div>
                      <div className="flex h-16 items-end gap-1.5">
                        {s.moods.map((m, i) => <div key={i} title={`${m.score}/5 · ${new Date(m.at).toLocaleDateString()}`} style={{ height: `${m.score * 20}%` }} className="w-full max-w-6 rounded-t-md bg-[#7C5CFC]" />)}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section>
                <h2 className="mb-3 text-lg font-bold text-[#121214]">Recommended for you</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {recommended.map(({ kind, title, level, meta, icon: Icon, to }) => (
                    <button key={title} onClick={() => navigate(to)} className="m-card m-lime-panel group relative flex min-h-[112px] items-center justify-between overflow-hidden p-4 text-left transition hover:-translate-y-0.5">
                      <div><div className="flex items-center gap-1.5 text-xs text-[#121214]/60"><BookOpen size={13} /> {kind}</div><div className="mt-1 text-lg font-extrabold text-[#121214]">{title}</div>
                        <div className="mt-3 flex items-center gap-2 text-xs text-[#121214]/60"><span className="rounded-md border border-[#121214]/30 bg-[#121214]/5 px-1.5 py-0.5">{level}</span><span>• {meta}</span></div></div>
                      <Icon size={64} strokeWidth={1.4} className="mr-2 text-[#121214] transition group-hover:rotate-6" />
                    </button>
                  ))}
                </div>
                <button onClick={() => navigate('/resources')} className="m-card mt-4 flex w-full items-center justify-center gap-2 py-3 text-sm font-bold text-[#121214] transition hover:bg-[#F3F0FF]">See all resources <ArrowUpRight size={16} /></button>
              </section>
            </div>

            <div className="space-y-6">
              <motion.div initial={{ opacity: 0, rotate: 0 }} animate={{ opacity: 1, rotate: 3 }} whileHover={{ rotate: 0 }} className="m-card origin-center p-5 shadow-[0_24px_50px_-24px_rgba(60,40,160,0.5)]">
                <div className="flex items-start justify-between">
                  <h3 className="text-2xl font-extrabold leading-tight text-[#121214]">{s?.streak ? <>You’re on a<br />{s.streak}-day streak</> : <>Start your<br />streak today</>}</h3>
                  <div className="flex items-center gap-1 text-3xl font-extrabold"><Zap size={28} fill="#C6F135" stroke="#121214" /> {s?.streak ?? 0}</div>
                </div>
                <div className="mt-4 flex gap-2">
                  {week.map((d, i) => {
                    const done = active.has(dayKey(d));
                    return <div key={i} title={d.toDateString()} className={`grid h-9 w-9 place-items-center rounded-full border-[1.5px] border-[#121214] text-sm font-bold ${done ? 'bg-[#C6F135]' : 'bg-white'}`}>{done ? <Zap size={16} fill="#121214" /> : d.toLocaleDateString(undefined, { weekday: 'narrow' })}</div>;
                  })}
                </div>
                <div className="mt-5 space-y-3">
                  {bars.map(({ label, n, goal }) => (
                    <div key={label}><div className="mb-1 flex justify-between text-xs"><span className="font-bold">{label}</span><span className="text-[#121214]/50">{n}</span></div>
                      <div className="h-2.5 rounded-full border border-[#121214]/20 bg-[#121214]/5"><div className="h-full rounded-full bg-[#14B8A6]" style={{ width: `${Math.min(100, (n / goal) * 100)}%` }} /></div></div>
                  ))}
                </div>
                <button onClick={() => navigate('/resources')} className="mt-4 flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline">Add an entry <ArrowUpRight size={14} /></button>
              </motion.div>

              <div className="relative overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-6 text-white">
                <h3 className="text-2xl font-extrabold leading-tight">Talk to a real<br />counsellor, today</h3>
                <p className="mt-2 max-w-[16rem] text-xs text-white/70">{s?.pendingRequests ? `${s.pendingRequests} request${s.pendingRequests > 1 ? 's' : ''} waiting for a reply.` : 'Confidential 1-to-1 sessions with verified campus counsellors.'}</p>
                <button onClick={() => navigate('/student/sessions?tab=book')} className="mt-5 rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white hover:bg-black">Book a session</button>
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
