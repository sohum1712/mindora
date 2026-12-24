import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import Navigation from '@/components/Navigation';

type Props = {
  title: string;
  subtitle?: ReactNode;
  /** Right-aligned content in the header row (stat tiles, buttons…) */
  actions?: ReactNode;
  children: ReactNode;
  /** Hide the navigation (e.g. when the page already renders its own) */
  noNav?: boolean;
  /** Remove inner padding for full-bleed layouts like chat */
  flush?: boolean;
};

/** Shared page frame: lavender backdrop + big white rounded panel, matching the student dashboard. */
export default function PageShell({ title, subtitle, actions, children, noNav, flush }: Props) {
  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      {!noNav && <Navigation />}
      <div className="h-24" />
      <main className="mx-auto max-w-7xl px-3 pb-12 sm:px-5">
        <div className={`rounded-[2.25rem] bg-[#FBFAFF] shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)] ${flush ? 'overflow-hidden' : 'p-5 sm:p-8'}`}>
          <div className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${flush ? 'p-5 sm:p-8 pb-4' : 'mb-8'}`}>
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-4xl font-extrabold text-[#121214] sm:text-5xl"
              >
                {title}
              </motion.h1>
              {subtitle && <p className="mt-2 text-[#121214]/60">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
