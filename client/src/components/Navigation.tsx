import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, BookOpen, CalendarDays, ChevronDown, Home, LayoutDashboard,
  HelpCircle, LogOut, Menu, MessageCircle, Sparkles, User as UserIcon, MessagesSquare, Settings, Video, X,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { clearSession } from '@/utils/session';
import { api } from '@/utils/api';
import { useAuth } from '@/hooks/useAuth';
import NotificationBell from '@/components/NotificationBell';

type Item = { name: string; href: string; icon: typeof Home };

const publicItems: Item[] = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'How it works', href: '/#how', icon: Sparkles },
  { name: 'Features', href: '/#features', icon: LayoutDashboard },
  { name: 'FAQ', href: '/#faq', icon: HelpCircle },
];

const studentItems: Item[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Session', href: '/session', icon: Video },
  { name: 'Appointments', href: '/student/sessions', icon: CalendarDays },
  { name: 'Community', href: '/community', icon: MessagesSquare },
  { name: 'Messages', href: '/chats', icon: MessageCircle },
  { name: 'Resources', href: '/resources', icon: BookOpen },
];

const counsellorItems: Item[] = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Bookings', href: '/sessions', icon: CalendarDays },
  { name: 'Community', href: '/community', icon: MessagesSquare },
  { name: 'Messages', href: '/chats', icon: MessageCircle },
  { name: 'Resources', href: '/resources', icon: BookOpen },
];

const initials = (name: string) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'M';

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const { user: stored, role: userType } = useAuth();
  const user = stored ? { name: String(stored.fullName || 'there'), email: String(stored.email || '') } : null;
  const [unreadMsgs, setUnreadMsgs] = useState(0);

  useEffect(() => {
    if (!user) return;
    const load = () => api.get('/messages/unread-count').then((r) => setUnreadMsgs(r.data.unread)).catch(() => undefined);
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [user?.email]);
  const items = !user ? publicItems : userType === 'counsellor' ? counsellorItems : studentItems;
  const isActive = (p: string) => (p.includes('#') ? false : location.pathname === p && !(p === '/' && location.hash));

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const logout = () => {
    clearSession();
    navigate('/login');
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <nav className="mx-auto max-w-7xl rounded-[2rem] bg-[#121214] px-4 py-2.5 shadow-[0_12px_40px_-12px_rgba(18,18,20,0.6)] sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <Logo tone="light" to="/" />

          {/* Desktop links */}
          <div className="hidden items-center gap-1 md:flex">
            {items.map(({ name, href, icon: Icon }) => (
              <Link
                key={name}
                to={href}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive(href) ? 'text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {isActive(href) && (
                  <motion.span
                    layoutId="mindora-active-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-white/15"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <Icon size={16} />
                {name}
                {name === 'Messages' && unreadMsgs > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#C6F135] px-1 text-[11px] font-extrabold text-[#121214]">{unreadMsgs}</span>
                )}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="hidden items-center gap-3 md:flex">
            {user && <NotificationBell />}
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenu((v) => !v)}
                  className="flex items-center gap-3 rounded-full py-1 pl-1 pr-2 text-left text-white hover:bg-white/10"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#C6F135] text-sm font-extrabold text-[#121214]">
                    {initials(user.name)}
                  </span>
                  <span className="leading-tight">
                    <span className="block text-sm font-bold">Hi, {user.name.replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, '').split(' ')[0]}!</span>
                    <span className="block max-w-[140px] truncate text-xs text-white/50">{user.email}</span>
                  </span>
                  <ChevronDown size={16} className="text-white/60" />
                </button>
                <AnimatePresence>
                  {menu && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="absolute right-0 mt-3 w-52 overflow-hidden rounded-2xl border border-white/10 bg-[#1E1E24] p-1.5 text-sm text-white shadow-xl"
                    >
                      <Link to="/" className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-white/10" onClick={() => setMenu(false)}>
                        <Home size={16} /> Home page
                      </Link>
                      <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-white/10" onClick={() => setMenu(false)}>
                        <UserIcon size={16} /> My profile
                      </Link>
                      <Link to="/settings" className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-white/10" onClick={() => setMenu(false)}>
                        <Settings size={16} /> Settings
                      </Link>
                      <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-white/10">
                        <LogOut size={16} /> Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link to="/login" className="px-3 text-sm font-semibold text-white/70 hover:text-white">Log in</Link>
                <button
                  onClick={() => navigate('/role')}
                  className="flex items-center gap-2 rounded-full bg-[#C6F135] px-5 py-2.5 text-sm font-bold text-[#121214] transition hover:brightness-95"
                >
                  Get started <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>

          <button onClick={() => setOpen((v) => !v)} className="rounded-full p-2 text-white md:hidden" aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden md:hidden"
            >
              <div className="space-y-1 pb-3 pt-4">
                {items.map(({ name, href, icon: Icon }) => (
                  <Link
                    key={name}
                    to={href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ${
                      isActive(href) ? 'bg-white/15 text-white' : 'text-white/70'
                    }`}
                  >
                    <Icon size={18} /> {name}
                  </Link>
                ))}
                {user ? (
                  <button onClick={logout} className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-white/70">
                    <LogOut size={18} /> Log out
                  </button>
                ) : (
                  <button
                    onClick={() => { setOpen(false); navigate('/role'); }}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#C6F135] py-3 text-sm font-bold text-[#121214]"
                  >
                    Get started <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
