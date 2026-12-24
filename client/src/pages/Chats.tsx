import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, MessageSquarePlus, Search, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import PageLoading, { ErrorBox } from '@/components/PageSkeleton';
import { api, apiMessage } from '@/utils/api';
import { fmtDate, fmtTime, initials } from '@/utils/format';

type Conv = { id: string; with: { id: string; role: 'student' | 'counsellor'; name: string }; lastMessage: string; lastMessageAt: string; unread?: number };
type Msg = { id: string; text: string; at: string; mine: boolean; senderName: string };
type Person = { id: string; role: 'student' | 'counsellor'; name: string; subtitle: string };

const Avatar = ({ name, role, size = 44 }: { name: string; role: string; size?: number }) => (
  <span style={{ width: size, height: size }} className={`grid shrink-0 place-items-center rounded-xl font-extrabold ${role === 'counsellor' ? 'bg-[#7C5CFC] text-white' : 'bg-[#C6F135] text-[#121214]'}`}>{initials(name)}</span>
);

const when = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? fmtTime(d) : fmtDate(d, { day: 'numeric', month: 'short' });
};

export default function Chats() {
  const [params, setParams] = useSearchParams();
  const [convs, setConvs] = useState<Conv[] | null>(null);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState(params.get('c') || '');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [picker, setPicker] = useState(false);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [pq, setPq] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const lastAt = useRef<string>('');

  const loadConvs = useCallback(async () => {
    try { const { data } = await api.get('/messages/conversations'); setConvs(data); setError(''); }
    catch (e) { setError(apiMessage(e, 'Could not load your messages')); }
  }, []);

  const openWith = useCallback(async (role: string, id: string) => {
    try {
      const { data } = await api.post('/messages/conversations', { role, id });
      setActiveId(data.id); setParams({ c: data.id }, { replace: true }); setPicker(false); await loadConvs();
    } catch (e) { toast.error(apiMessage(e, 'Could not start the conversation')); }
  }, [loadConvs, setParams]);

  useEffect(() => { loadConvs(); const t = setInterval(loadConvs, 8000); return () => clearInterval(t); }, [loadConvs]);

  // Deep link: /chats?to=role:id
  useEffect(() => {
    const to = params.get('to');
    if (to) { const [role, id] = to.split(':'); if (role && id) openWith(role, id); }
  }, [params, openWith]);

  // Load + poll the active thread
  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    let alive = true;
    lastAt.current = '';
    setLoadingThread(true);
    const pull = async (initial: boolean) => {
      try {
        const { data } = await api.get(`/messages/conversations/${activeId}/messages`, { params: initial ? {} : { after: lastAt.current } });
        if (!alive) return;
        if (initial) setMessages(data.messages);
        else if (data.messages.length) setMessages((p) => [...p, ...data.messages.filter((m: Msg) => !p.some((x) => x.id === m.id))]);
        const all: Msg[] = data.messages;
        if (all.length) lastAt.current = all[all.length - 1].at;
        if (initial) setLoadingThread(false);
      } catch (e) { if (alive && initial) { setLoadingThread(false); toast.error(apiMessage(e, 'Could not open this conversation')); setActiveId(''); } }
    };
    pull(true);
    const t = setInterval(() => pull(false), 4000);
    return () => { alive = false; clearInterval(t); };
  }, [activeId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, activeId]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending || !activeId) return;
    setSending(true);
    try {
      const { data } = await api.post(`/messages/conversations/${activeId}/messages`, { text: body });
      setMessages((p) => [...p, data]); lastAt.current = data.at; setText(''); loadConvs();
    } catch (e) { toast.error(apiMessage(e, 'Message not sent')); } finally { setSending(false); }
  };

  const openPicker = async () => {
    setPicker(true);
    if (people) return;
    try {
      const [c, s] = await Promise.all([api.get('/counsellors'), api.get('/community/suggestions')]);
      const map = new Map<string, Person>();
      (c.data as any[]).forEach((x) => map.set(`counsellor:${x.id}`, { id: x.id, role: 'counsellor', name: x.name, subtitle: x.title || x.specialization || 'Counsellor' }));
      (s.data as Person[]).forEach((x) => map.set(`${x.role}:${x.id}`, x));
      setPeople([...map.values()]);
    } catch (e) { toast.error(apiMessage(e)); setPeople([]); }
  };

  const active = convs?.find((c) => c.id === activeId);
  const filtered = useMemo(() => (convs || []).filter((c) => c.with.name.toLowerCase().includes(search.toLowerCase())), [convs, search]);
  const fp = (people || []).filter((p) => p.name.toLowerCase().includes(pq.toLowerCase()));

  // Group messages by day
  const grouped = useMemo(() => {
    const out: { day: string; items: Msg[] }[] = [];
    messages.forEach((m) => { const day = fmtDate(m.at, { weekday: 'long', day: 'numeric', month: 'short' }); const last = out[out.length - 1]; if (last?.day === day) last.items.push(m); else out.push({ day, items: [m] }); });
    return out;
  }, [messages]);

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="m-panel !p-0 !mb-3 flex h-[calc(100dvh-7rem)] min-h-[28rem] overflow-hidden">
        {/* List */}
        <aside className={`${activeId ? 'hidden md:flex' : 'flex'} w-full flex-col border-r-[1.5px] border-[#121214]/15 bg-white md:w-80 md:shrink-0`}>
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Messages</h1>
              <button onClick={openPicker} aria-label="New message" className="grid h-10 w-10 place-items-center rounded-full bg-[#121214] text-white hover:bg-black"><MessageSquarePlus size={18} /></button></div>
            <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#121214]/40" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations" className="w-full rounded-full border-[1.5px] border-[#121214]/20 bg-[#F7F5FF] py-2.5 pl-10 pr-4 text-sm focus:border-[#7C5CFC] focus:outline-none" /></div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {error ? <div className="p-4"><ErrorBox message={error} onRetry={loadConvs} /></div> : !convs ? <PageLoading /> : filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#121214]/50">{convs.length ? 'No matches.' : 'No conversations yet. Start one with the + button.'}</div>
            ) : filtered.map((c) => (
              <button key={c.id} onClick={() => { setActiveId(c.id); setParams({ c: c.id }, { replace: true }); }} className={`flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-[#F7F5FF] ${c.id === activeId ? 'bg-[#ECE8FF]' : ''}`}>
                <Avatar name={c.with.name} role={c.with.role} />
                <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="truncate font-bold">{c.with.name}</span><span className="shrink-0 text-[11px] text-[#121214]/40">{when(c.lastMessageAt)}</span></span>
                  <span className="flex items-center justify-between gap-2"><span className={`truncate text-xs ${c.unread ? 'font-bold text-[#121214]' : 'text-[#121214]/55'}`}>{c.lastMessage || 'No messages yet'}</span>{!!c.unread && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#7C5CFC] px-1 text-[11px] font-bold text-white">{c.unread}</span>}</span></span>
              </button>
            ))}
          </div>
        </aside>

        {/* Thread */}
        <section className={`${activeId ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-1 flex-col bg-[#FBFAFF]`}>
          {!active ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-[#121214]/50"><div><MessageSquarePlus className="mx-auto mb-3" size={44} /><p className="font-bold text-[#121214]">Select a conversation</p><p className="text-sm">or start a new one with the + button</p></div></div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b-[1.5px] border-[#121214]/10 bg-white px-5 py-3">
                <button onClick={() => { setActiveId(''); setParams({}, { replace: true }); }} className="rounded-full p-2 hover:bg-[#ECE8FF] md:hidden" aria-label="Back"><ArrowLeft size={18} /></button>
                <Avatar name={active.with.name} role={active.with.role} size={40} />
                <div><div className="font-extrabold">{active.with.name}</div><div className="text-xs capitalize text-[#121214]/50">{active.with.role}</div></div>
              </header>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                {loadingThread ? <PageLoading /> : messages.length === 0 ? <p className="py-10 text-center text-sm text-[#121214]/50">Say hello 👋 — this is the start of your conversation.</p> : grouped.map((g) => (
                  <div key={g.day} className="space-y-2">
                    <div className="text-center text-[11px] font-bold uppercase tracking-wide text-[#121214]/35">{g.day}</div>
                    {g.items.map((m) => (
                      <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${m.mine ? 'rounded-br-md bg-[#7C5CFC] text-white' : 'rounded-bl-md border-[1.5px] border-[#121214] bg-white'}`}>
                          <p className="whitespace-pre-wrap break-words">{m.text}</p><div className={`mt-1 text-[10px] ${m.mine ? 'text-white/60' : 'text-[#121214]/40'}`}>{fmtTime(m.at)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t-[1.5px] border-[#121214]/10 bg-white p-4">
                <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1} maxLength={2000} placeholder="Type a message…  (Enter to send)"
                  className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border-[1.5px] border-[#121214]/20 px-4 py-2.5 text-sm focus:border-[#7C5CFC] focus:outline-none" />
                <button type="submit" disabled={!text.trim() || sending} aria-label="Send" className="grid h-11 w-11 place-items-center rounded-full bg-[#121214] text-white hover:bg-black disabled:opacity-40">{sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}</button>
              </form>
            </>
          )}
        </section>
      </div>

      {picker && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#121214]/60 p-4 backdrop-blur-sm" onClick={() => setPicker(false)}>
          <div role="dialog" onClick={(e) => e.stopPropagation()} className="max-h-[80vh] w-full max-w-md overflow-hidden rounded-[2rem] border-[1.5px] border-[#121214] bg-white shadow-2xl">
            <div className="flex items-center justify-between p-5 pb-3"><h2 className="text-xl font-extrabold">New message</h2><button onClick={() => setPicker(false)} aria-label="Close" className="rounded-full p-1.5 hover:bg-[#ECE8FF]"><X size={18} /></button></div>
            <div className="px-5 pb-3"><input autoFocus value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Search people…" className="w-full rounded-full border-[1.5px] border-[#121214]/20 px-4 py-2.5 text-sm focus:border-[#7C5CFC] focus:outline-none" /></div>
            <div className="max-h-[50vh] overflow-y-auto pb-3">
              {!people ? <PageLoading /> : fp.length === 0 ? <p className="p-6 text-center text-sm text-[#121214]/50">No people found.</p> : fp.map((p) => (
                <button key={`${p.role}:${p.id}`} onClick={() => openWith(p.role, p.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#F7F5FF]">
                  <Avatar name={p.name} role={p.role} size={40} /><span><span className="block font-bold">{p.name}</span><span className="block text-xs text-[#121214]/55">{p.subtitle}</span></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
