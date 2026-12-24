import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { chatApi } from '@/utils/api';
import { getRole } from '@/hooks/useAuth';

type ChatMessage = { role: 'user' | 'assistant'; text: string; error?: boolean };

/** Pages where the AI chat helper appears (it would only be noise on forms, calls and inboxes). */
const SHOW_ON = ['/', '/dashboard', '/resources', '/community', '/student/sessions'];

const GREETING: ChatMessage = { role: 'assistant', text: 'Hi! I’m Mindora, your AI companion. How are you feeling today?' };
const SUGGESTIONS = ['I feel stressed about exams', 'Help me sleep better', 'I feel lonely', 'Quick breathing exercise'];
const STORE = 'mindora:chat';

/** Renders **bold** and line breaks from the model's markdown-ish replies. */
const Rich = ({ text }: { text: string }) => (
  <>
    {text.split('\n').map((line, i) => (
      <Fragment key={i}>
        {i > 0 && <br />}
        {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => (part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <Fragment key={j}>{part}</Fragment>))}
      </Fragment>
    ))}
  </>
);

export default function ChatWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try { const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); if (Array.isArray(saved) && saved.length) return saved; } catch { /* ignore */ }
    return [GREETING];
  });
  const endRef = useRef<HTMLDivElement>(null);

  // Counsellors don't need the student companion on their dashboard
  const visible = SHOW_ON.includes(pathname) && !(pathname === '/dashboard' && getRole() === 'counsellor');

  useEffect(() => { sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-40))); }, [messages]);
  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [open, messages, sending]);
  useEffect(() => { setOpen(false); }, [pathname]);

  const canSend = useMemo(() => input.trim().length > 0 && !sending, [input, sending]);

  const send = async (text = input) => {
    const body = text.trim();
    if (!body || sending) return;
    const history = messages.filter((m) => !m.error).slice(-10).map((m) => ({ role: m.role, text: m.text }));
    setInput(''); setSending(true);
    setMessages((p) => [...p, { role: 'user', text: body }]);
    try {
      const { data } = await chatApi.post('/chat', { message: body, history }, { timeout: 40000 });
      setMessages((p) => [...p, { role: 'assistant', text: data?.reply || 'I’m here — could you tell me a little more?' }]);
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; code?: string };
      const msg = e.response?.data?.error || (e.code === 'ECONNABORTED' ? 'That took too long. Please try again.' : 'I can’t reach the chat service right now. Please try again in a moment.');
      setMessages((p) => [...p, { role: 'assistant', text: msg, error: true }]);
    } finally { setSending(false); }
  };

  const reset = () => { setMessages([GREETING]); sessionStorage.removeItem(STORE); };

  if (!visible) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="absolute bottom-[4.5rem] right-0 flex h-[min(34rem,72vh)] w-[calc(100vw-2.5rem)] max-w-[24rem] flex-col overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] bg-white shadow-[0_24px_60px_-20px_rgba(60,40,160,0.55)]"
            role="dialog" aria-label="Chat with Mindora"
          >
            <header className="flex items-center gap-3 bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] px-4 py-3.5 text-white">
              <LogoMark size={34} />
              <div className="flex-1 leading-tight"><div className="font-extrabold">Mindora AI</div><div className="flex items-center gap-1 text-xs text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-[#C6F135]" /> Online · replies instantly</div></div>
              <button onClick={reset} aria-label="Start a new chat" title="New chat" className="rounded-full p-2 hover:bg-white/15"><RotateCcw size={16} /></button>
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-2 hover:bg-white/15"><X size={18} /></button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto bg-[#FBFAFF] p-4">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-br-md bg-[#121214] text-white' : m.error ? 'rounded-bl-md border-[1.5px] border-[#E5484D] bg-[#E5484D]/10 text-[#B4232A]' : 'rounded-bl-md border-[1.5px] border-[#121214] bg-white'}`}>
                    <Rich text={m.text} />
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start"><div className="flex gap-1 rounded-2xl rounded-bl-md border-[1.5px] border-[#121214] bg-white px-4 py-3">
                  {[0, 1, 2].map((d) => <motion.span key={d} className="h-2 w-2 rounded-full bg-[#7C5CFC]" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.15 }} />)}
                </div></div>
              )}
              {messages.length === 1 && !sending && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="flex items-center gap-1 rounded-full border-[1.5px] border-[#121214] bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#C6F135]"><Sparkles size={12} className="text-[#7C5CFC]" /> {s}</button>)}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="border-t-[1.5px] border-[#121214]/10 bg-white p-3">
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value)} disabled={sending} maxLength={1000} placeholder={sending ? 'Mindora is typing…' : 'Type a message…'}
                  className="min-w-0 flex-1 rounded-full border-[1.5px] border-[#121214]/25 px-4 py-2.5 text-sm focus:border-[#7C5CFC] focus:outline-none" />
                <button type="submit" disabled={!canSend} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#121214] text-white hover:bg-black disabled:opacity-40"><Send size={16} /></button>
              </form>
              <p className="mt-2 text-center text-[10px] text-[#121214]/45">AI support, not a substitute for professional care. In an emergency call your local helpline.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close chat' : 'Open chat with Mindora'} aria-expanded={open}
        className="group relative grid h-16 w-16 place-items-center rounded-full border-[1.5px] border-[#121214] bg-[#121214] shadow-[4px_4px_0_#C6F135] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#C6F135]">
        {open ? <X className="text-white" size={26} /> : <LogoMark size={40} />}
        {!open && <span className="absolute -right-1 -top-1 h-4 w-4 animate-pulse rounded-full border-2 border-[#121214] bg-[#C6F135]" />}
      </button>
    </div>
  );
}
