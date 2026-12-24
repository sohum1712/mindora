import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, ArrowUpRight, Brain, CalendarCheck, Check, ChevronDown, Flame, GraduationCap, HeartHandshake,
  Lock, MessageCircle, MessagesSquare, Mic, NotebookPen, Play, ShieldCheck, Sparkles, Type, Video, Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import Logo from '@/components/Logo';
import { useTavus } from '@/contexts/TavusContext';
import { useAuth } from '@/hooks/useAuth';
import { apiMessage } from '@/utils/api';

const fadeUp = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } };
const view = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-60px' }, variants: fadeUp, transition: { duration: 0.5 } } as const;

const steps = [
  { n: '01', title: 'Check in', text: 'Tell Mindora how you feel with a 10-second mood check-in. Build a streak that keeps you honest with yourself.', icon: Zap, bg: 'bg-[#C6F135]' },
  { n: '02', title: 'Talk it through', text: 'Chat by text, voice or with a lifelike avatar that responds to your mood — any hour, no judgment.', icon: MessageCircle, bg: 'bg-[#E4E0FF]' },
  { n: '03', title: 'Meet a counsellor', text: 'Book a real, verified counsellor in a few taps, join the call from the app and keep your notes in one place.', icon: CalendarCheck, bg: 'bg-[#FFF3C4]' },
];

const moments = [
  { emoji: '😰', title: 'Exam stress at 2 a.m.', text: 'A calm voice and a breathing exercise, right when you need it.' },
  { emoji: '🏠', title: 'Feeling homesick', text: 'Talk to someone who gets it, or find your people in the community.' },
  { emoji: '😴', title: 'Can’t switch off', text: 'Wind-down audio, a gratitude list and a sleep routine you can track.' },
  { emoji: '🫶', title: 'Not sure where to start', text: 'No labels, no forms. Just say what’s on your mind.' },
];

const faqs = [
  { q: 'What is Mindora?', a: 'Mindora is an emotion-aware mental wellness companion for university students. It combines an AI chat and avatar companion, booking with real counsellors, a supportive community and daily self-care tools.' },
  { q: 'Is Mindora a replacement for therapy?', a: 'No. The AI companion offers everyday emotional support and coping ideas, and it never gives a diagnosis. For ongoing or serious concerns, book a session with a counsellor or contact a professional.' },
  { q: 'Who can see my conversations and notes?', a: 'Your journal, mood check-ins and chats are tied to your account and not shown to other students. A counsellor only sees the details you share when you book or message them. You can download or delete your data from Settings at any time.' },
  { q: 'What if I’m in crisis?', a: 'Please call your local emergency number or a helpline right away. In India you can call Tele-MANAS on 14416. Mindora is not an emergency service.' },
  { q: 'I’m a counsellor — can I join?', a: 'Yes. Register as a counsellor, set your availability and start receiving session requests from students.' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { isLoggedIn } = useAuth();
  const { replica, createConversation } = useTavus();
  const [starting, setStarting] = useState(false);
  const [open, setOpen] = useState(0);
  const video = replica?.thumbnail_video_url;

  // Smooth-scroll to /#section links
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0 }); return; }
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }, [hash]);

  const startSession = async () => {
    if (!isLoggedIn) { toast.info('Log in to start a session with your AI companion.'); navigate('/login', { state: { from: '/' } }); return; }
    setStarting(true);
    try {
      const { conversation_url } = await createConversation();
      navigate(`/session?url=${encodeURIComponent(conversation_url)}`);
    } catch (e) { toast.error(apiMessage(e, 'Could not start the session. Please try again.')); }
    finally { setStarting(false); }
  };

  return (
    <div className="overflow-x-clip bg-[#EBE8FF] pb-6">
      {/* ───────── Hero ───────── */}
      <section className="relative mx-auto max-w-7xl px-3 pt-4 sm:px-5">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-[#FBFAFF] px-6 pb-12 pt-10 shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)] sm:px-12 sm:pt-14">
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#7C5CFC]/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-[#C6F135]/40 blur-3xl" />

          <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-1.5 text-sm font-bold">
                <Sparkles size={14} className="text-[#7C5CFC]" /> Emotion-aware mental wellness for students
              </motion.span>
              <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-5 text-5xl font-extrabold leading-[1.02] text-[#121214] sm:text-6xl xl:text-7xl">
                Feel heard,<br />
                <span className="relative inline-block">
                  <span className="relative z-10 text-[#7C5CFC]">not alone.</span>
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 14" fill="none" aria-hidden><path d="M3 9c60-8 130-9 294-2" stroke="#C6F135" strokeWidth="9" strokeLinecap="round" /></svg>
                </span>
              </motion.h1>
              <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-6 max-w-xl text-lg text-[#121214]/65">
                Mindora pairs a caring AI companion that notices how you feel with real, verified counsellors and a community that gets student life — available 24/7, private by design.
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={startSession} disabled={starting} className="group flex items-center gap-2 rounded-full bg-[#121214] px-7 py-4 text-base font-bold text-white shadow-[5px_5px_0_#C6F135] transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#C6F135] disabled:opacity-60">
                  <MessageCircle size={18} /> {starting ? 'Starting…' : 'Talk to Mindora'} <ArrowRight size={17} className="transition group-hover:translate-x-1" />
                </button>
                {isLoggedIn ? (
                  <Link to="/dashboard" className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-7 py-4 text-base font-bold transition hover:bg-[#C6F135]">Open my dashboard <ArrowUpRight size={17} /></Link>
                ) : (
                  <Link to="/role" className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-7 py-4 text-base font-bold transition hover:bg-[#C6F135]">Create free account <ArrowUpRight size={17} /></Link>
                )}
              </motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-[#121214]/70">
                {['24/7 availability', 'Verified counsellors', 'Private by design'].map((t) => <span key={t} className="flex items-center gap-1.5"><Check size={16} className="rounded-full bg-[#C6F135] p-0.5 text-[#121214]" /> {t}</span>)}
              </motion.div>
            </div>

            {/* Hero collage */}
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15, duration: 0.6 }} className="relative mx-auto w-full max-w-xl">
              <div className="relative overflow-hidden rounded-[2.25rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#3B2FA0] shadow-[10px_10px_0_#C6F135]">
                <div className="relative aspect-[4/4.4] w-full lg:aspect-auto lg:h-[min(34rem,calc(100dvh-13rem))]">
                  <div className="absolute inset-0 grid place-items-center"><Brain size={150} className="text-white/25" strokeWidth={1.1} /></div>
                  {video && <video src={video} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />}
                </div>
                <button onClick={startSession} aria-label="Start a session" className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-bold shadow-lg backdrop-blur hover:bg-white">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-[#121214] text-white"><Play size={13} fill="white" /></span> Meet your companion
                </button>
              </div>

              <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 5 }} className="absolute -left-6 top-10 hidden rounded-2xl border-[1.5px] border-[#121214] bg-white p-3 shadow-xl sm:block">
                <div className="text-xs font-bold text-[#121214]/50">How are you feeling?</div>
                <div className="mt-1.5 flex gap-1.5 text-xl">{['😞', '😐', '🙂', '😄'].map((e, i) => <span key={e} className={`grid h-9 w-9 place-items-center rounded-xl border border-[#121214]/20 ${i === 2 ? 'bg-[#C6F135]' : ''}`}>{e}</span>)}</div>
              </motion.div>
              <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 6 }} className="absolute -right-4 top-24 hidden items-center gap-3 rounded-2xl border-[1.5px] border-[#121214] bg-[#C6F135] p-3 shadow-xl sm:flex">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#121214] text-white"><Flame size={20} /></span>
                <div className="leading-tight"><div className="text-xl font-extrabold">12-day</div><div className="text-xs font-semibold">check-in streak</div></div>
              </motion.div>
              <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 5.5 }} className="absolute -bottom-6 right-6 hidden items-center gap-3 rounded-2xl border-[1.5px] border-[#121214] bg-white p-3 shadow-xl sm:flex">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#7C5CFC] text-white"><CalendarCheck size={20} /></span>
                <div className="leading-tight"><div className="text-sm font-extrabold">Session confirmed</div><div className="text-xs text-[#121214]/60">Today · 3:00 PM</div></div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ───────── Ticker ───────── */}
      <div className="mx-auto mt-5 max-w-7xl overflow-hidden px-3 sm:px-5">
        <div className="flex gap-3 overflow-x-auto rounded-full border-[1.5px] border-[#121214] bg-[#121214] px-4 py-3 text-sm font-bold text-white [scrollbar-width:none]">
          {['Text, voice & avatar support', 'Real counsellors, real sessions', 'Mood check-ins & streaks', 'Journal, habits & gratitude', 'A community that cares', 'Free to start'].map((t) => (
            <span key={t} className="flex shrink-0 items-center gap-2 pr-3"><Zap size={14} className="text-[#C6F135]" fill="#C6F135" /> {t}</span>
          ))}
        </div>
      </div>

      {/* ───────── How it works ───────── */}
      <section id="how" className="mx-auto mt-24 max-w-7xl scroll-mt-28 px-3 sm:px-5">
        <motion.div {...view} className="mx-auto max-w-2xl text-center">
          <span className="rounded-full border-[1.5px] border-[#121214] bg-[#C6F135] px-4 py-1 text-sm font-bold">How it works</span>
          <h2 className="mt-4 text-4xl font-extrabold sm:text-5xl">Support in three simple steps</h2>
          <p className="mt-3 text-[#121214]/60">No long forms. No waiting rooms. Start where you are.</p>
        </motion.div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map(({ n, title, text, icon: Icon, bg }, i) => (
            <motion.div key={n} {...view} transition={{ duration: 0.5, delay: i * 0.1 }} className={`m-card relative overflow-hidden p-7 transition hover:-translate-y-1 hover:shadow-[7px_7px_0_#121214] ${bg}`}>
              <div className="flex items-center justify-between"><span className="text-5xl font-extrabold text-[#121214]/15">{n}</span><span className="grid h-14 w-14 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-white"><Icon size={26} /></span></div>
              <h3 className="mt-6 text-2xl font-extrabold">{title}</h3>
              <p className="mt-2 text-[#121214]/70">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ───────── Features bento ───────── */}
      <section id="features" className="mx-auto mt-24 max-w-7xl scroll-mt-28 px-3 sm:px-5">
        <motion.div {...view} className="mx-auto max-w-2xl text-center">
          <span className="rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-1 text-sm font-bold">Features</span>
          <h2 className="mt-4 text-4xl font-extrabold sm:text-5xl">Everything you need to look after your mind</h2>
        </motion.div>

        <div className="mt-12 grid gap-5 lg:grid-cols-6">
          <motion.div {...view} className="relative overflow-hidden rounded-[2rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-8 text-white lg:col-span-4">
            <span className="rounded-full bg-[#C6F135] px-3 py-1 text-xs font-bold text-[#121214]">AI companion</span>
            <h3 className="mt-4 max-w-md text-3xl font-extrabold leading-tight sm:text-4xl">An avatar that notices how you feel</h3>
            <p className="mt-3 max-w-md text-white/75">Talk by text, voice or face-to-face with a lifelike avatar. Mindora adapts its tone to your mood and never judges.</p>
            <div className="mt-6 flex flex-wrap gap-3 text-sm font-bold">
              {[[Type, 'Text'], [Mic, 'Voice'], [Video, 'Avatar']].map(([I, l]) => { const Icon = I as typeof Type; return <span key={l as string} className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2"><Icon size={15} /> {l as string}</span>; })}
            </div>
            <Brain className="pointer-events-none absolute -bottom-8 -right-6 h-56 w-56 text-white/10" strokeWidth={1} />
          </motion.div>

          <motion.div {...view} transition={{ delay: 0.08, duration: 0.5 }} className="m-card m-lime-panel p-7 lg:col-span-2">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-white"><HeartHandshake size={22} /></span>
            <h3 className="mt-5 text-2xl font-extrabold">Real counsellors</h3>
            <p className="mt-2 text-sm text-[#121214]/70">Book verified counsellors, see their real availability and join the session from the app.</p>
          </motion.div>

          <motion.div {...view} className="m-card bg-[#FFF3C4] p-7 lg:col-span-2">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-white"><Flame size={22} /></span>
            <h3 className="mt-5 text-2xl font-extrabold">Check-ins & streaks</h3>
            <p className="mt-2 text-sm text-[#121214]/70">A 10-second mood check-in each day. Watch your patterns and keep your streak alive.</p>
            <div className="mt-4 flex gap-1.5">{[1, 1, 1, 1, 0, 1, 1].map((d, i) => <span key={i} className={`grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-[#121214] ${d ? 'bg-[#C6F135]' : 'bg-white'}`}>{d ? <Zap size={14} fill="#121214" /> : ''}</span>)}</div>
          </motion.div>

          <motion.div {...view} transition={{ delay: 0.08, duration: 0.5 }} className="m-card bg-[#E4E0FF] p-7 lg:col-span-2">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-white"><NotebookPen size={22} /></span>
            <h3 className="mt-5 text-2xl font-extrabold">Journal & habits</h3>
            <p className="mt-2 text-sm text-[#121214]/70">Write it out, track small habits and list what you’re grateful for — saved privately to your account.</p>
          </motion.div>

          <motion.div {...view} transition={{ delay: 0.16, duration: 0.5 }} className="m-card p-7 lg:col-span-2">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-[#C6F135]"><MessagesSquare size={22} /></span>
            <h3 className="mt-5 text-2xl font-extrabold">A kind community</h3>
            <p className="mt-2 text-sm text-[#121214]/70">Share, follow, comment and message peers and counsellors who understand student life.</p>
          </motion.div>

          <motion.div {...view} className="m-card flex flex-col gap-5 bg-[#121214] p-7 text-white sm:flex-row sm:items-center lg:col-span-6">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#C6F135] text-[#121214]"><ShieldCheck size={26} /></span>
            <div className="flex-1"><h3 className="text-2xl font-extrabold">Private by design</h3><p className="mt-1 text-sm text-white/70">Your account data stays yours. Download or delete everything from Settings whenever you like.</p></div>
            <span className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold"><Lock size={15} /> You’re in control</span>
          </motion.div>
        </div>
      </section>

      {/* ───────── Moments ───────── */}
      <section className="mx-auto mt-24 max-w-7xl px-3 sm:px-5">
        <div className="rounded-[2.5rem] bg-[#FBFAFF] p-6 shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)] sm:p-12">
          <motion.div {...view} className="max-w-2xl">
            <h2 className="text-4xl font-extrabold sm:text-5xl">Built for the moments that actually happen</h2>
            <p className="mt-3 text-[#121214]/60">Student life isn’t a checklist. Mindora meets you in the messy middle.</p>
          </motion.div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {moments.map((m, i) => (
              <motion.div key={m.title} {...view} transition={{ duration: 0.45, delay: i * 0.07 }} className="m-card p-6 transition hover:-translate-y-1 hover:shadow-[6px_6px_0_#C6F135]">
                <div className="text-4xl">{m.emoji}</div><h3 className="mt-4 text-lg font-extrabold">{m.title}</h3><p className="mt-1.5 text-sm text-[#121214]/65">{m.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Two audiences ───────── */}
      <section className="mx-auto mt-24 grid max-w-7xl gap-5 px-3 sm:px-5 md:grid-cols-2">
        <motion.div {...view} className="relative overflow-hidden rounded-[2.25rem] border-[1.5px] border-[#121214] bg-[#C6F135] p-8 sm:p-10">
          <GraduationCap size={44} /><h3 className="mt-5 text-3xl font-extrabold">I’m a student</h3>
          <p className="mt-2 max-w-sm text-[#121214]/75">Talk to your AI companion, track your mood, book a counsellor and find your community.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link to="/signup/student" className="rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black">Sign up as student</Link><Link to="/login/student" className="rounded-full border-[1.5px] border-[#121214] bg-white/60 px-6 py-3 text-sm font-bold hover:bg-white">Log in</Link></div>
        </motion.div>
        <motion.div {...view} transition={{ delay: 0.08, duration: 0.5 }} className="relative overflow-hidden rounded-[2.25rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-8 text-white sm:p-10">
          <HeartHandshake size={44} /><h3 className="mt-5 text-3xl font-extrabold">I’m a counsellor</h3>
          <p className="mt-2 max-w-sm text-white/75">Set your availability, accept session requests, run video sessions and keep private notes.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link to="/signup/counsellor" className="rounded-full bg-[#C6F135] px-6 py-3 text-sm font-bold text-[#121214] hover:brightness-95">Register as counsellor</Link><Link to="/login/counsellor" className="rounded-full border-[1.5px] border-white/60 px-6 py-3 text-sm font-bold hover:bg-white/10">Log in</Link></div>
          <div className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 rounded-full bg-white/10" />
        </motion.div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section id="faq" className="mx-auto mt-24 max-w-3xl scroll-mt-28 px-3 sm:px-5">
        <motion.h2 {...view} className="text-center text-4xl font-extrabold sm:text-5xl">Questions, answered</motion.h2>
        <div className="mt-10 space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className={`m-card overflow-hidden transition ${isOpen ? 'shadow-[5px_5px_0_#C6F135]' : ''}`}>
                <button onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 p-5 text-left text-lg font-extrabold">
                  {f.q}<ChevronDown size={20} className={`shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-5 pb-5 text-[#121214]/70">{f.a}</motion.p>}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* ───────── Final CTA + footer ───────── */}
      <section className="mx-auto mt-24 max-w-7xl px-3 sm:px-5">
        <div className="relative overflow-hidden rounded-[2.5rem] border-[1.5px] border-[#121214] bg-[#121214] px-6 py-14 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#7C5CFC]/50 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-56 w-56 rounded-full bg-[#C6F135]/40 blur-2xl" />
          <h2 className="relative mx-auto max-w-2xl text-4xl font-extrabold sm:text-5xl">You don’t have to figure it out alone.</h2>
          <p className="relative mx-auto mt-3 max-w-lg text-white/70">Start with one honest check-in. Mindora will take it from there.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={startSession} className="rounded-full bg-[#C6F135] px-8 py-4 text-base font-bold text-[#121214] hover:brightness-95">Talk to Mindora</button>
            <Link to={isLoggedIn ? '/dashboard' : '/role'} className="rounded-full border-[1.5px] border-white/50 px-8 py-4 text-base font-bold hover:bg-white/10">{isLoggedIn ? 'Go to dashboard' : 'Create an account'}</Link>
          </div>
        </div>

        <footer className="mt-10 grid gap-8 px-2 pb-6 text-sm sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div><Logo tone="dark" /><p className="mt-3 max-w-xs text-[#121214]/60">Emotion-aware mental wellness for students. Not a substitute for emergency or professional care.</p></div>
          <div><div className="mb-3 font-extrabold">Explore</div><ul className="space-y-2 text-[#121214]/70"><li><Link to="/#how" className="hover:text-[#7C5CFC]">How it works</Link></li><li><Link to="/#features" className="hover:text-[#7C5CFC]">Features</Link></li><li><Link to="/#faq" className="hover:text-[#7C5CFC]">FAQ</Link></li><li><Link to="/feedback" className="hover:text-[#7C5CFC]">Share feedback</Link></li></ul></div>
          <div><div className="mb-3 font-extrabold">Students</div><ul className="space-y-2 text-[#121214]/70"><li><Link to="/signup/student" className="hover:text-[#7C5CFC]">Sign up</Link></li><li><Link to="/login/student" className="hover:text-[#7C5CFC]">Log in</Link></li><li><Link to="/resources" className="hover:text-[#7C5CFC]">Resources</Link></li><li><Link to="/community" className="hover:text-[#7C5CFC]">Community</Link></li></ul></div>
          <div><div className="mb-3 font-extrabold">Counsellors</div><ul className="space-y-2 text-[#121214]/70"><li><Link to="/signup/counsellor" className="hover:text-[#7C5CFC]">Register</Link></li><li><Link to="/login/counsellor" className="hover:text-[#7C5CFC]">Log in</Link></li><li>In crisis? Tele-MANAS <a href="tel:14416" className="font-bold text-[#121214] underline">14416</a></li></ul></div>
        </footer>
        <p className="pb-4 text-center text-xs text-[#121214]/45">© {new Date().getFullYear()} Mindora. All rights reserved.</p>
      </section>
    </div>
  );
}
