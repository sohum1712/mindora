import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, GraduationCap, HeartHandshake, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import Logo from '@/components/Logo';

const perks = [
  { icon: HeartHandshake, title: 'Personalised support', text: 'Matched with the right professional for your needs' },
  { icon: ShieldCheck, title: 'A safe space', text: 'Judgment-free environment to share and grow' },
  { icon: Lock, title: 'Confidential', text: 'Your privacy and security come first' },
];

const roles = [
  {
    to: '/login/student',
    title: "I'm a student",
    text: 'Chat with your AI companion, book counsellors and track your wellbeing.',
    icon: GraduationCap,
    bg: 'bg-[#C6F135]',
  },
  {
    to: '/login/counsellor',
    title: "I'm a counsellor",
    text: 'Manage bookings, support students and see how your sessions are going.',
    icon: HeartHandshake,
    bg: 'bg-[#E4E0FF]',
  },
];

export default function Roll() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#EBE8FF] p-3 sm:p-5">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between rounded-[2rem] bg-[#121214] px-5 py-3">
          <Logo tone="light" />
          <button onClick={() => navigate('/')} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white/70 hover:text-white">
            <ArrowLeft size={16} /> Home
          </button>
        </header>

        <main className="mt-5 grid gap-6 rounded-[2.25rem] bg-[#FBFAFF] p-6 shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)] sm:p-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="flex flex-col justify-between gap-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-1.5 text-sm font-semibold">
                <Sparkles size={14} className="text-[#7C5CFC]" /> Join Mindora
              </span>
              <h1 className="mt-4 text-4xl font-extrabold leading-tight text-[#121214] sm:text-5xl">
                Take the first step towards better mental health
              </h1>
            </div>
            <ul className="space-y-3">
              {perks.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-center gap-4 rounded-2xl border-[1.5px] border-[#121214] bg-white p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#7C5CFC] text-white"><Icon size={20} /></span>
                  <div>
                    <div className="font-bold text-[#121214]">{title}</div>
                    <div className="text-sm text-[#121214]/60">{text}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-center gap-4">
            <h2 className="text-lg font-bold text-[#121214]">How would you like to continue?</h2>
            {roles.map(({ to, title, text, icon: Icon, bg }, i) => (
              <motion.div key={to} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
                <Link
                  to={to}
                  className={`group relative flex items-center justify-between gap-4 overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] ${bg} p-6 transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#121214]`}
                >
                  <div>
                    <div className="text-2xl font-extrabold text-[#121214]">{title}</div>
                    <p className="mt-1 max-w-xs text-sm text-[#121214]/70">{text}</p>
                    <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#121214] px-4 py-2 text-sm font-bold text-white">
                      Continue <ArrowUpRight size={15} />
                    </span>
                  </div>
                  <Icon size={84} strokeWidth={1.3} className="shrink-0 text-[#121214] transition group-hover:rotate-6" />
                </Link>
              </motion.div>
            ))}
            <p className="mt-2 text-center text-sm text-[#121214]/60">
              New here?{' '}
              <Link to="/signup" className="font-bold text-[#7C5CFC] hover:underline">Create an account</Link>
              {' · '}
              <Link to="/login" className="font-bold text-[#7C5CFC] hover:underline">Sign in</Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
