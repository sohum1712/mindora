import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Check, Clock, Loader2, MessageSquare, Phone, Save, Star, Video, X } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import PageLoading, { ErrorBox } from '@/components/PageSkeleton';
import SlotPicker from '@/components/booking/SlotPicker';
import { Booking, statusLabel, statusStyle } from '@/components/booking/types';
import { api, apiMessage } from '@/utils/api';
import { useAuth } from '@/hooks/useAuth';
import { fmtDate, fmtDateTime, fmtTime, initials, timeUntil } from '@/utils/format';

type Filter = 'pending' | 'upcoming' | 'completed' | 'closed' | 'all';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'pending', label: 'Requests' }, { id: 'upcoming', label: 'Upcoming' }, { id: 'completed', label: 'Completed' }, { id: 'closed', label: 'Cancelled' }, { id: 'all', label: 'All' },
];

const TypeIcon = ({ t }: { t: Booking['sessionType'] }) => (t === 'Video Call' ? <Video size={14} /> : t === 'Voice Call' ? <Phone size={14} /> : <MessageSquare size={14} />);

export default function CounsellorBookings() {
  const navigate = useNavigate();
  const { userId } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const loadedOnce = useRef(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('pending');
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState('');
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [proposing, setProposing] = useState(false);
  const [proposed, setProposed] = useState('');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    try { const { data } = await api.get('/bookings'); setBookings(data); setError(''); loadedOnce.current = true; }
    catch (e) { if (!loadedOnce.current) setError(apiMessage(e, 'Could not load bookings')); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  const matches = (b: Booking, f: Filter) =>
    f === 'all' ? true : f === 'pending' ? b.status === 'pending' : f === 'upcoming' ? b.status === 'accepted' : f === 'completed' ? b.status === 'completed' : ['cancelled', 'declined'].includes(b.status);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, (bookings || []).filter((b) => matches(b, f.id)).length])) as Record<Filter, number>, [bookings]);
  const list = useMemo(() => (bookings || []).filter((b) => matches(b, filter)).sort((a, b) => (filter === 'completed' || filter === 'closed' || filter === 'all' ? +new Date(b.startsAt) - +new Date(a.startsAt) : +new Date(a.startsAt) - +new Date(b.startsAt))), [bookings, filter]);
  const selected = list.find((b) => b.id === selectedId) || null;

  useEffect(() => { if (!selected && list.length) setSelectedId(list[0].id); }, [list, selected]);
  useEffect(() => { setDeclining(false); setProposing(false); setReason(''); setProposed(''); setNotes(selected?.counsellorNotes || ''); }, [selected?.id]);

  const patch = async (b: Booking, body: Record<string, unknown>, success: string) => {
    setBusy(String(body.action));
    try { await api.patch(`/bookings/${b.id}`, body); toast.success(success); setDeclining(false); setProposing(false); await load(); }
    catch (e) { toast.error(apiMessage(e)); } finally { setBusy(''); }
  };

  const saveNotes = async (b: Booking) => {
    setBusy('notes');
    try { await api.patch(`/bookings/${b.id}/notes`, { notes }); toast.success('Notes saved'); await load(); }
    catch (e) { toast.error(apiMessage(e)); } finally { setBusy(''); }
  };

  const hasStarted = (b: Booking) => new Date(b.startsAt).getTime() <= Date.now();

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="m-panel space-y-6">
        <div><h1 className="m-title">Bookings</h1><p className="mt-2 text-[#121214]/60">Confirm requests, propose new times, run sessions and keep notes.</p></div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} className={`flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] px-4 py-2 text-sm font-bold transition ${filter === f.id ? 'bg-[#121214] text-white' : 'bg-white hover:bg-[#C6F135]'}`}>
              {f.label}<span className={`rounded-full px-2 py-0.5 text-[11px] ${filter === f.id ? 'bg-white/20' : 'bg-[#ECE8FF]'}`}>{counts[f.id]}</span>
            </button>
          ))}
        </div>

        {error ? <ErrorBox message={error} onRetry={load} /> : !bookings ? <PageLoading label="Loading bookings…" /> : (
          <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
            <div className="space-y-3 lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1">
              {list.length === 0 && <div className="m-card p-6 text-center text-sm text-[#121214]/60">{filter === 'pending' ? 'No pending requests right now.' : 'Nothing here yet.'}</div>}
              {list.map((b) => (
                <button key={b.id} onClick={() => setSelectedId(b.id)} className={`m-card w-full p-4 text-left transition hover:-translate-y-0.5 ${selectedId === b.id ? 'shadow-[5px_5px_0_#C6F135]' : ''}`}>
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#7C5CFC] font-extrabold text-white">{initials(b.studentName)}</span>
                    <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{b.studentName}</div><div className="text-xs text-[#121214]/60">{fmtDate(b.startsAt)} · {fmtTime(b.startsAt)}</div></div>
                    <span className={`rounded-full border border-[#121214] px-2 py-0.5 text-[10px] font-bold ${statusStyle[b.status]}`}>{b.status === 'pending' && b.proposedStartsAt ? 'Proposed' : statusLabel[b.status].split(' ')[0]}</span>
                  </div>
                </button>
              ))}
            </div>

            <div>
              {!selected ? <div className="m-card grid min-h-[20rem] place-items-center p-8 text-center text-[#121214]/50"><div><Calendar className="mx-auto mb-3" size={40} />Select a booking to see the details.</div></div> : (
                <motion.div key={selected.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="m-card space-y-5 p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#7C5CFC] text-xl font-extrabold text-white">{initials(selected.studentName)}</span>
                      <div><h2 className="text-2xl font-extrabold">{selected.studentName}</h2>
                        <span className={`mt-1 inline-block rounded-full border border-[#121214] px-3 py-0.5 text-xs font-bold ${statusStyle[selected.status]}`}>{statusLabel[selected.status]}</span></div>
                    </div>
                    <button onClick={() => navigate(`/chats?to=student:${selected.studentId}`)} className="flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-2.5 text-sm font-bold hover:bg-[#C6F135]"><MessageSquare size={15} /> Message student</button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      { label: 'Date', value: fmtDate(selected.startsAt, { weekday: 'long', day: 'numeric', month: 'short' }) },
                      { label: 'Time', value: `${fmtTime(selected.startsAt)} · ${selected.durationMinutes} min` },
                      { label: 'Format', value: selected.sessionType },
                    ].map((x, i) => (
                      <div key={i} className="rounded-2xl border border-[#121214]/15 bg-[#F7F5FF] p-3"><div className="text-xs font-bold text-[#121214]/50">{x.label}</div><div className="mt-0.5 flex items-center gap-1.5 font-bold">{i === 2 && <TypeIcon t={selected.sessionType} />}{x.value}</div></div>
                    ))}
                  </div>

                  {selected.topics.length > 0 && <div><div className="mb-1.5 text-xs font-bold uppercase text-[#121214]/50">Topics</div><div className="flex flex-wrap gap-1.5">{selected.topics.map((t) => <span key={t} className="rounded-full border border-[#121214]/30 bg-[#ECE8FF] px-3 py-1 text-xs font-semibold">{t}</span>)}</div></div>}
                  {selected.message && <div><div className="mb-1.5 text-xs font-bold uppercase text-[#121214]/50">Message from student</div><p className="rounded-2xl bg-[#F3F0FF] p-4 text-sm">{selected.message}</p></div>}
                  {selected.proposedStartsAt && selected.status === 'pending' && <div className="rounded-2xl border-[1.5px] border-[#121214] bg-[#FFF3C4] p-3 text-sm">You proposed <b>{fmtDateTime(selected.proposedStartsAt)}</b> — waiting for the student to respond.</div>}
                  {selected.status === 'declined' && selected.declineReason && <p className="text-sm text-[#B4232A]">Decline reason: {selected.declineReason}</p>}
                  {selected.rating && <div className="flex items-center gap-1">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} className={n <= selected.rating! ? 'text-amber-400' : 'text-[#121214]/20'} fill={n <= selected.rating! ? '#FBBF24' : 'none'} />)}<span className="ml-2 text-sm text-[#121214]/70">{selected.review}</span></div>}

                  {/* Actions */}
                  {selected.status === 'pending' && !declining && !proposing && (
                    <div className="flex flex-wrap gap-2">
                      <button disabled={!!busy} onClick={() => patch(selected, { action: 'accept' }, 'Session confirmed — the student was notified')} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-60">{busy === 'accept' ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Accept</button>
                      <button onClick={() => setProposing(true)} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-3 text-sm font-bold hover:bg-[#C6F135]">Propose another time</button>
                      <button onClick={() => setDeclining(true)} className="flex items-center gap-1.5 rounded-full border-[1.5px] border-[#E5484D] bg-white px-5 py-3 text-sm font-bold text-[#B4232A] hover:bg-[#E5484D]/10"><X size={15} /> Decline</button>
                    </div>
                  )}
                  {declining && (
                    <div className="space-y-3 rounded-2xl border-[1.5px] border-[#E5484D] bg-[#E5484D]/5 p-4">
                      <label className="text-sm font-bold">Reason (optional, shared with the student)<textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={2} className="mt-1 w-full resize-none rounded-xl border-[1.5px] border-[#121214]/20 bg-white p-3 text-sm" /></label>
                      <div className="flex gap-2"><button disabled={!!busy} onClick={() => patch(selected, { action: 'decline', reason }, 'Request declined')} className="rounded-full bg-[#E5484D] px-5 py-2.5 text-sm font-bold text-white">Confirm decline</button><button onClick={() => setDeclining(false)} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-2.5 text-sm font-bold">Back</button></div>
                    </div>
                  )}
                  {proposing && userId && (
                    <div className="space-y-3 rounded-2xl border-[1.5px] border-[#121214] bg-[#F7F5FF] p-4">
                      <div className="text-sm font-bold">Pick a time from your free slots</div>
                      <SlotPicker counsellorId={userId} value={proposed} onChange={setProposed} />
                      <div className="flex gap-2"><button disabled={!proposed || !!busy} onClick={() => patch(selected, { action: 'propose', startsAt: proposed }, 'New time proposed')} className="rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Send proposal</button><button onClick={() => setProposing(false)} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-2.5 text-sm font-bold">Back</button></div>
                    </div>
                  )}
                  {selected.status === 'accepted' && (
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => navigate(`/call/${selected.id}`)} disabled={!selected.canJoin} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-40"><Video size={15} /> {selected.canJoin ? 'Join session' : `Opens ${timeUntil(selected.joinOpensAt)}`}</button>
                      <button disabled={!hasStarted(selected) || !!busy} title={hasStarted(selected) ? '' : 'Available once the session has started'} onClick={() => patch(selected, { action: 'complete' }, 'Marked as completed')} className="rounded-full bg-[#7C5CFC] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">Mark completed</button>
                      <button disabled={!!busy} onClick={() => window.confirm('Cancel this session? The student will be notified.') && patch(selected, { action: 'cancel' }, 'Session cancelled')} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-3 text-sm font-bold hover:bg-[#E5484D]/10">Cancel session</button>
                    </div>
                  )}

                  {['accepted', 'completed'].includes(selected.status) && (
                    <div>
                      <div className="mb-1.5 text-xs font-bold uppercase text-[#121214]/50">Private session notes</div>
                      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={4000} rows={4} placeholder="Only you can see these notes." className="w-full resize-none rounded-xl border-[1.5px] border-[#121214]/20 p-3 text-sm focus:border-[#7C5CFC] focus:outline-none" />
                      <button disabled={busy === 'notes' || notes === selected.counsellorNotes} onClick={() => saveNotes(selected)} className="mt-2 flex items-center gap-2 rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Save size={14} /> Save notes</button>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
