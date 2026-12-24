import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HeartHandshake, Lock, ShieldCheck } from 'lucide-react';
import Logo from '@/components/Logo';
import ServerStatus from './ServerStatus';

type Props = {
  title: string;
  subtitle: string;
  badge?: string;
  /** Wide card for long forms */
  wide?: boolean;
  headline?: string;
  children: ReactNode;
  footer?: ReactNode;
};

const perks = [
  { icon: HeartHandshake, text: 'Support that adapts to how you feel' },
  { icon: ShieldCheck, text: 'Confidential and judgment-free' },
  { icon: Lock, text: 'Your data stays private and secure' },
];

/** Two-pane auth layout: violet brand panel on the left, white form card on the right. */
export default function AuthShell({ title, subtitle, badge, wide, headline, children, footer }: Props) {
  return (
    <div className="min-h-screen bg-[#EBE8FF] p-3 sm:p-5">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-[2.25rem] border-[1.5px] border-[#121214] bg-white shadow-[0_30px_80px_-30px_rgba(60,40,160,0.45)] sm:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[0.9fr_1.1fr]">
        {/* Brand panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#7C5CFC] to-[#3B2FA0] p-10 text-white lg:flex">
          <Logo tone="light" />
          <div>
            <span className="rounded-full bg-[#C6F135] px-3 py-1 text-xs font-bold text-[#121214]">Mindora</span>
            <h2 className="mt-5 text-4xl font-extrabold leading-tight">{headline ?? 'Mental wellness that understands you.'}</h2>
            <ul className="mt-8 space-y-3">
              {perks.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15"><Icon size={17} /></span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/50">© {new Date().getFullYear()} Mindora. All rights reserved.</p>
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-10 h-48 w-48 rounded-full bg-[#C6F135]/25" />
        </aside>

        {/* Form pane */}
        <main className="flex flex-col p-5 sm:p-10">
          <div className="mb-6 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#121214]/60 hover:text-[#121214]">
              <ArrowLeft size={16} /> Back to home
            </Link>
            <div className="lg:hidden"><Logo tone="dark" /></div>
          </div>
          <div className={`mx-auto flex w-full flex-1 flex-col justify-center ${wide ? 'max-w-xl' : 'max-w-md'}`}>
            {badge && <span className="mb-3 w-fit rounded-full border-[1.5px] border-[#121214] bg-[#C6F135] px-3 py-1 text-xs font-bold">{badge}</span>}
            <h1 className="text-3xl font-extrabold text-[#121214] sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm text-[#121214]/60">{subtitle}</p>
            <div className="mt-7"><ServerStatus />{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-[#121214]/60">{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}
