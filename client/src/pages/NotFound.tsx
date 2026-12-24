import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowLeft, Compass, Home, LayoutDashboard, LogIn } from 'lucide-react';
import Logo from '@/components/Logo';
import { isLoggedIn } from '@/hooks/useAuth';

export default function NotFound() {
  const { pathname } = useLocation();
  const loggedIn = isLoggedIn();

  useEffect(() => { console.warn('404: no route for', pathname); }, [pathname]);

  return (
    <div className="min-h-screen bg-[#EBE8FF] p-3 sm:p-5">
      <header className="mx-auto flex max-w-6xl items-center justify-between rounded-[2rem] bg-[#121214] px-5 py-3">
        <Logo tone="light" />
        <Link to={loggedIn ? '/dashboard' : '/login'} className="rounded-full bg-[#C6F135] px-5 py-2 text-sm font-bold text-[#121214]">{loggedIn ? 'Dashboard' : 'Log in'}</Link>
      </header>
      <main className="mx-auto mt-5 grid max-w-6xl place-items-center rounded-[2.25rem] bg-[#FBFAFF] px-6 py-20 text-center shadow-[0_30px_80px_-30px_rgba(60,40,160,0.35)]">
        <div className="max-w-md">
          <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl border-[1.5px] border-[#121214] bg-[#C6F135]"><Compass size={38} /></div>
          <div className="text-7xl font-extrabold text-[#7C5CFC]">404</div>
          <h1 className="mt-2 text-3xl font-extrabold">This page wandered off</h1>
          <p className="mt-3 text-[#121214]/60">The page <code className="rounded bg-[#ECE8FF] px-1.5 py-0.5 text-sm">{pathname}</code> doesn’t exist or has moved.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/" className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black"><Home size={16} /> Home</Link>
            <Link to={loggedIn ? '/dashboard' : '/login'} className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-6 py-3 text-sm font-bold hover:bg-[#C6F135]">{loggedIn ? <><LayoutDashboard size={16} /> Dashboard</> : <><LogIn size={16} /> Log in</>}</Link>
            <button onClick={() => window.history.back()} className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-6 py-3 text-sm font-bold hover:bg-[#ECE8FF]"><ArrowLeft size={16} /> Back</button>
          </div>
        </div>
      </main>
    </div>
  );
}
