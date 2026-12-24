import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarClock, Heart, MessageCircle, MessageSquare, Star, UserPlus } from 'lucide-react';
import { api } from '@/utils/api';

type Item = { id: string; type: string; title: string; body: string; link: string; read: boolean; createdAt: string };

const icons: Record<string, typeof Bell> = {
  booking: CalendarClock, message: MessageSquare, like: Heart, comment: MessageCircle, follow: UserPlus, review: Star,
};

const ago = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.items); setUnread(data.unread);
    } catch { /* offline: keep last state */ }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const markAll = async () => {
    setItems((p) => p.map((i) => ({ ...i, read: true }))); setUnread(0);
    await api.post('/notifications/read-all').catch(() => undefined);
  };

  const openItem = async (n: Item) => {
    setOpen(false);
    if (!n.read) {
      setItems((p) => p.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
      setUnread((u) => Math.max(0, u - 1));
      api.post(`/notifications/${n.id}/read`).catch(() => undefined);
    }
    if (n.link) navigate(n.link);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen((o) => !o); if (!open) load(); }}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        className="relative grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#C6F135] px-1 text-[11px] font-extrabold text-[#121214]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-3 w-80 overflow-hidden rounded-2xl border border-white/10 bg-[#1E1E24] text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-sm font-extrabold">Notifications</span>
            {unread > 0 && <button onClick={markAll} className="text-xs font-bold text-[#C6F135] hover:underline">Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-white/50">You’re all caught up.</p>}
            {items.map((n) => {
              const Icon = icons[n.type] || Bell;
              return (
                <button key={n.id} onClick={() => openItem(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-white/5 ${n.read ? 'opacity-60' : ''}`}>
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10"><Icon size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{n.title}</span>
                    {n.body && <span className="block truncate text-xs text-white/60">{n.body}</span>}
                    <span className="text-[11px] text-white/40">{ago(n.createdAt)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#C6F135]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
