import { useState } from 'react';
import { Check, Loader2, MessageSquare, Phone, Video, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, apiField, apiMessage } from '@/utils/api';
import { fmtDateTime, initials } from '@/utils/format';
import SlotPicker from './SlotPicker';

export type CounsellorCard = {
  id: string; name: string; title: string; specializations: string[]; qualifications: string; experience: string;
  languages: string[]; bio: string; rating: number | null; reviewCount: number; slotMinutes: number;
};

const TYPES = [
  { id: 'Video Call', icon: Video }, { id: 'Voice Call', icon: Phone }, { id: 'Chat', icon: MessageSquare },
] as const;
const TOPICS = ['Anxiety', 'Exam stress', 'Sleep', 'Relationships', 'Low mood', 'Burnout', 'Homesickness', 'Career'];

export default function BookingDialog({ counsellor, onClose, onBooked }: { counsellor: CounsellorCard; onClose: () => void; onBooked: () => void }) {
  const [startsAt, setStartsAt] = useState('');
  const [sessionType, setSessionType] = useState<(typeof TYPES)[number]['id']>('Video Call');
  const [topics, setTopics] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const toggle = (t: string) => setTopics((p) => (p.includes(t) ? p.filter((x) => x !== t) : p.length < 5 ? [...p, t] : p));

  const submit = async () => {
    if (!startsAt) { setError('Choose a day and time first'); toast.error('Choose a day and time first'); return; }
    setBusy(true); setError('');
    try {
      await api.post('/bookings', { counsellorId: counsellor.id, startsAt, sessionType, topics, message });
      setDone(true); onBooked();
    } catch (e) {
      const msg = apiMessage(e, 'Could not book this session');
      setError(msg); toast.error(msg);
      if (apiField(e) === 'startsAt') setStartsAt('');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#121214]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-[2rem] border-[1.5px] border-[#121214] bg-white p-6 shadow-2xl sm:rounded-[2rem]">
        {done ? (
          <div className="py-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-[1.5px] border-[#121214] bg-[#C6F135]"><Check size={30} /></div>
            <h2 className="mt-4 text-2xl font-extrabold">Request sent!</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[#121214]/70">
              {counsellor.name} will confirm your session for <b>{fmtDateTime(startsAt)}</b>. You’ll get a notification as soon as they respond.
            </p>
            <button onClick={onClose} className="mt-6 rounded-full bg-[#121214] px-8 py-3 text-sm font-bold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#7C5CFC] text-lg font-extrabold text-white">{initials(counsellor.name)}</span>
                <div><h2 className="text-xl font-extrabold">Book {counsellor.name}</h2><p className="text-sm text-[#121214]/60">{counsellor.title || 'Counsellor'} · {counsellor.slotMinutes}-minute session</p></div>
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-[#ECE8FF]"><X size={20} /></button>
            </div>

            <div className="mt-6 space-y-6">
              <section><h3 className="mb-2 text-sm font-extrabold">1 · Pick a time</h3><SlotPicker counsellorId={counsellor.id} value={startsAt} onChange={(v) => { setStartsAt(v); setError(''); }} /></section>
              <section>
                <h3 className="mb-2 text-sm font-extrabold">2 · How would you like to meet?</h3>
                <div className="grid grid-cols-3 gap-2">
                  {TYPES.map(({ id, icon: Icon }) => (
                    <button key={id} type="button" onClick={() => setSessionType(id)} className={`flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#121214] px-3 py-3 text-sm font-bold ${sessionType === id ? 'bg-[#121214] text-white' : 'bg-white hover:bg-[#C6F135]'}`}><Icon size={16} /> {id}</button>
                  ))}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-sm font-extrabold">3 · What would you like to talk about? <span className="font-normal text-[#121214]/50">(optional)</span></h3>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => <button key={t} type="button" onClick={() => toggle(t)} className={`rounded-full border-[1.5px] px-3 py-1.5 text-xs font-bold ${topics.includes(t) ? 'border-[#121214] bg-[#C6F135]' : 'border-[#121214]/30 bg-white hover:border-[#121214]'}`}>{t}</button>)}
                </div>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} rows={3} placeholder="Anything you’d like your counsellor to know beforehand…"
                  className="mt-3 w-full resize-none rounded-xl border-[1.5px] border-[#121214]/20 p-3 text-sm focus:border-[#7C5CFC] focus:outline-none" />
              </section>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl border-[1.5px] border-[#E5484D] bg-[#E5484D]/10 p-3 text-sm font-semibold text-[#B4232A]">{error}</p>}
            <div className="mt-6 flex items-center justify-between gap-3">
              <p className="text-xs text-[#121214]/60">{startsAt ? <>Selected: <b>{fmtDateTime(startsAt)}</b></> : 'No time selected yet'}</p>
              <div className="flex gap-2">
                <button onClick={onClose} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-3 text-sm font-bold hover:bg-[#ECE8FF]">Cancel</button>
                <button onClick={submit} disabled={busy} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-60">
                  {busy && <Loader2 size={15} className="animate-spin" />} Request session
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
