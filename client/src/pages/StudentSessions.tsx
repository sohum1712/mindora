import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, CalendarPlus, Check, Clock, Heart, MessageSquare, Phone, Search, Star, Video, X } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import PageLoading, { ErrorBox } from '@/components/PageSkeleton';
import BookingDialog, { CounsellorCard } from '@/components/booking/BookingDialog';
import ReviewDialog from '@/components/booking/ReviewDialog';
import { Booking, statusLabel, statusStyle } from '@/components/booking/types';
import { api, apiMessage } from '@/utils/api';
import { fmtDate, fmtDateTime, fmtTime, initials, timeUntil } from '@/utils/format';

const TypeIcon = ({ t }: { t: Booking['sessionType'] }) => (t === 'Video Call' ? <Video className="h-3.5 w-3.5" /> : t === 'Voice Call' ? <Phone className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />);

export default function StudentSessions() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'book' ? 'book' : 'mine';
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const loadedOnce = useRef(false);
  const [counsellors, setCounsellors] = useState<CounsellorCard[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [booking, setBooking] = useState<CounsellorCard | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState('');

  const loadBookings = useCallback(async () => {
    try { const { data } = await api.get('/bookings'); setBookings(data); setError(''); loadedOnce.current = true; }
    catch (e) { if (!loadedOnce.current) setError(apiMessage(e, 'Could not load your appointments')); }
  }, []);
  const loadCounsellors = useCallback(async (query = '') => {
    try { const { data } = await api.get('/counsellors', { params: { q: query } }); setCounsellors(data); }
    catch (e) { toast.error(apiMessage(e, 'Could not load counsellors')); setCounsellors([]); }
  }, []);

  useEffect(() => { loadBookings(); const t = setInterval(loadBookings, 30000); return () => clearInterval(t); }, [loadBookings]);
  useEffect(() => { const t = setTimeout(() => loadCounsellors(q), 250); return () => clearTimeout(t); }, [q, loadCounsellors]);

  const act = async (b: Booking, action: string, success: string) => {
    setBusyId(b.id + action);
    try { await api.patch(`/bookings/${b.id}`, { action }); toast.success(success); await loadBookings(); }
    catch (e) { toast.error(apiMessage(e)); } finally { setBusyId(''); }
  };

  const { upcoming, pending, past, needsReview, stats, next } = useMemo(() => {
    const list = bookings || [];
    const up = list.filter((b) => b.status === 'accepted').sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
    const pend = list.filter((b) => b.status === 'pending').sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
    const done = list.filter((b) => ['completed', 'cancelled', 'declined'].includes(b.status));
    const rated = list.filter((b) => b.rating);
    return {
      upcoming: up, pending: pend, past: done,
      needsReview: list.filter((b) => b.status === 'completed' && !b.rating),
      next: up[0] || null,
      stats: {
        completed: list.filter((b) => b.status === 'completed').length,
        upcoming: up.length, pending: pend.length,
        rating: rated.length ? rated.reduce((s, b) => s + (b.rating || 0), 0) / rated.length : 0,
      },
    };
  }, [bookings]);

  const message = (id: string) => navigate(`/chats?to=counsellor:${id}`);

  const JoinButton = ({ b }: { b: Booking }) => (
    <button
      onClick={() => navigate(`/call/${b.id}`)} disabled={!b.canJoin}
      title={b.canJoin ? 'Join now' : `Opens ${fmtDateTime(b.joinOpensAt)}`}
      className="flex items-center gap-2 rounded-full bg-[#121214] px-5 py-2.5 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-40">
      <Video size={15} /> {b.canJoin ? 'Join session' : `Opens ${timeUntil(b.joinOpensAt)}`}
    </button>
  );

  const BookingCard = ({ b }: { b: Booking }) => {
    const d = new Date(b.startsAt);
    return (
      <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`m-card flex flex-col gap-4 p-5 sm:flex-row ${b.status === 'accepted' ? 'm-lime-panel' : ''}`}>
        <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-white text-center leading-none">
          <div><div className="text-xs font-bold uppercase text-[#7C5CFC]">{fmtDate(d, { month: 'short' })}</div><div className="text-3xl font-extrabold">{d.getDate()}</div></div>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold">{b.counsellorName}</span>
            <span className={`rounded-full border border-[#121214] px-2.5 py-0.5 text-[11px] font-bold ${statusStyle[b.status]}`}>{statusLabel[b.status]}</span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-[#121214]/70">
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {fmtTime(d)} · {b.durationMinutes} min</span>
            <span className="flex items-center gap-1"><TypeIcon t={b.sessionType} /> {b.sessionType}</span>
          </div>
          {b.topics.length > 0 && <div className="flex flex-wrap gap-1.5">{b.topics.map((t) => <span key={t} className="rounded-full border border-[#121214]/30 bg-white px-2.5 py-0.5 text-xs">{t}</span>)}</div>}
          {b.status === 'declined' && b.declineReason && <p className="text-xs text-[#B4232A]">Reason: {b.declineReason}</p>}
          {b.proposedStartsAt && b.status === 'pending' && (
            <div className="rounded-2xl border-[1.5px] border-[#121214] bg-[#FFF3C4] p-3 text-sm">
              <b>{b.counsellorName}</b> proposed a new time: <b>{fmtDateTime(b.proposedStartsAt)}</b>
              <div className="mt-2 flex gap-2">
                <button disabled={!!busyId} onClick={() => act(b, 'accept-proposal', 'New time confirmed')} className="flex items-center gap-1 rounded-full bg-[#121214] px-4 py-1.5 text-xs font-bold text-white"><Check size={13} /> Accept</button>
                <button disabled={!!busyId} onClick={() => act(b, 'decline-proposal', 'Request cancelled')} className="flex items-center gap-1 rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-1.5 text-xs font-bold"><X size={13} /> Decline</button>
              </div>
            </div>
          )}
          {b.status === 'completed' && b.rating && <div className="flex items-center gap-1 text-xs">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= b.rating! ? 'text-amber-400' : 'text-[#121214]/20'} fill={n <= b.rating! ? '#FBBF24' : 'none'} />)} <span className="ml-1 text-[#121214]/60">{b.review}</span></div>}
          <div className="flex flex-wrap gap-2 pt-1">
            {b.status === 'accepted' && <JoinButton b={b} />}
            {b.status === 'completed' && !b.rating && <button onClick={() => setReviewing(b)} className="flex items-center gap-2 rounded-full bg-[#7C5CFC] px-5 py-2.5 text-sm font-bold text-white"><Star size={15} /> Rate session</button>}
            {['pending', 'accepted'].includes(b.status) && (
              <button disabled={!!busyId} onClick={() => window.confirm('Cancel this appointment?') && act(b, 'cancel', 'Appointment cancelled')} className="rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-2.5 text-sm font-bold hover:bg-[#E5484D]/10">Cancel</button>
            )}
            <button onClick={() => message(b.counsellorId)} className="flex items-center gap-1.5 rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-2.5 text-sm font-bold hover:bg-[#C6F135]"><MessageSquare size={14} /> Message</button>
            {['cancelled', 'declined', 'completed'].includes(b.status) && (
              <button onClick={() => setParams({ tab: 'book' })} className="rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-2.5 text-sm font-bold hover:bg-[#C6F135]">Book again</button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  const section = (title: string, list: Booking[], empty?: string) => (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title} <span className="text-[#121214]/40">({list.length})</span></h2>
      {list.length === 0 ? (empty ? <div className="m-card p-5 text-sm text-[#121214]/60">{empty}</div> : null) : <div className="grid gap-4 lg:grid-cols-2">{list.map((b) => <BookingCard key={b.id} b={b} />)}</div>}
    </section>
  );

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="m-panel space-y-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><h1 className="m-title">Appointments</h1><p className="mt-2 text-[#121214]/60">Request sessions, track confirmations and join your calls.</p></div>
          <div className="flex w-fit gap-1 rounded-full border-[1.5px] border-[#121214] bg-white p-1">
            {([['mine', 'My sessions', Calendar], ['book', 'Find a counsellor', CalendarPlus]] as const).map(([id, label, Icon]) => (
              <button key={id} onClick={() => setParams(id === 'book' ? { tab: 'book' } : {})} className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${tab === id ? 'bg-[#121214] text-white' : 'hover:bg-[#ECE8FF]'}`}><Icon className="h-4 w-4" /> {label}</button>
            ))}
          </div>
        </div>

        {tab === 'mine' ? (
          error ? <ErrorBox message={error} onRetry={loadBookings} /> : !bookings ? <PageLoading label="Loading your appointments…" /> : (
            <div className="space-y-8">
              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                <div className="relative overflow-hidden rounded-[1.75rem] border-[1.5px] border-[#121214] bg-gradient-to-br from-[#7C5CFC] to-[#5A3FE0] p-6 text-white sm:p-8">
                  {next ? (
                    <>
                      <span className="rounded-full bg-[#C6F135] px-3 py-1 text-xs font-bold text-[#121214]">Next appointment · {timeUntil(next.startsAt)}</span>
                      <h2 className="mt-4 text-3xl font-extrabold leading-tight">{next.counsellorName}</h2>
                      <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold"><span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" />{fmtDate(next.startsAt, { weekday: 'long', month: 'short', day: 'numeric' })}</span><span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{fmtTime(next.startsAt)}</span></div>
                      <div className="mt-6"><button onClick={() => navigate(`/call/${next.id}`)} disabled={!next.canJoin} className="rounded-full bg-[#121214] px-6 py-3 text-sm font-bold hover:bg-black disabled:opacity-50">{next.canJoin ? 'Join session' : `Opens ${timeUntil(next.joinOpensAt)}`}</button></div>
                    </>
                  ) : (
                    <>
                      <span className="rounded-full bg-[#C6F135] px-3 py-1 text-xs font-bold text-[#121214]">{pending.length ? `${pending.length} awaiting confirmation` : 'No upcoming sessions'}</span>
                      <h2 className="mt-4 text-3xl font-extrabold leading-tight">Talk to a real counsellor,<br />whenever you need.</h2>
                      <button onClick={() => setParams({ tab: 'book' })} className="mt-6 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold hover:bg-black">Find a counsellor</button>
                    </>
                  )}
                  <CalendarPlus className="pointer-events-none absolute -bottom-6 -right-4 h-44 w-44 text-white/10" strokeWidth={1.2} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Completed', value: stats.completed, icon: MessageSquare, bg: 'bg-[#FFF3C4]', c: 'text-amber-500' },
                    { label: 'Upcoming', value: stats.upcoming, icon: Calendar, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
                    { label: 'Awaiting reply', value: stats.pending, icon: Clock, bg: 'bg-[#E4E0FF]', c: 'text-[#7C5CFC]' },
                    { label: 'Avg. rating given', value: stats.rating ? stats.rating.toFixed(1) : '—', icon: Star, bg: 'bg-[#FFF3C4]', c: 'text-orange-500' },
                  ].map(({ label, value, icon: Icon, bg, c }) => (
                    <div key={label} className={`m-chip ${bg} flex flex-col justify-between p-4`}><Icon className={`${c} h-7 w-7`} /><div className="mt-4"><div className="text-2xl font-extrabold">{value}</div><div className="text-xs text-[#121214]/60">{label}</div></div></div>
                  ))}
                </div>
              </div>

              {needsReview.length > 0 && <div className="rounded-2xl border-[1.5px] border-[#121214] bg-[#C6F135]/40 p-4 text-sm font-semibold">You have {needsReview.length} completed session{needsReview.length > 1 ? 's' : ''} waiting for your review.</div>}
              {section('Upcoming', upcoming, 'Nothing confirmed yet. Request a session from “Find a counsellor”.')}
              {pending.length > 0 && section('Awaiting confirmation', pending)}
              {section('History', past, 'Completed and cancelled sessions will show up here.')}
            </div>
          )
        ) : (
          <div className="space-y-5">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#121214]/40" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, topic or language…" className="w-full rounded-full border-[1.5px] border-[#121214] bg-white py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-4 focus:ring-[#7C5CFC]/15" />
            </div>
            {!counsellors ? <PageLoading label="Finding counsellors…" /> : counsellors.length === 0 ? (
              <div className="m-card p-8 text-center text-sm text-[#121214]/60">No counsellors match your search.</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {counsellors.map((c) => (
                  <motion.div key={c.id} whileHover={{ y: -3 }} className="m-card m-lime-panel p-5">
                    <div className="flex items-start gap-4">
                      <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-[1.5px] border-[#121214] bg-[#7C5CFC] text-2xl font-extrabold text-white">{initials(c.name)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2"><div><h3 className="text-xl font-extrabold">{c.name}</h3><p className="text-sm font-semibold text-[#7C5CFC]">{c.title || 'Counsellor'}{c.experience ? ` · ${c.experience}` : ''}</p></div>
                          <span className="whitespace-nowrap rounded-full border-[1.5px] border-[#121214] bg-white px-2.5 py-0.5 text-xs font-bold">{c.rating ? `★ ${c.rating} (${c.reviewCount})` : 'New'}</span></div>
                        <p className="mt-2 line-clamp-2 text-sm text-[#121214]/70">{c.bio || c.qualifications}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">{c.specializations.map((s) => <span key={s} className="rounded-full border border-[#121214]/40 bg-white px-2.5 py-0.5 text-xs">{s}</span>)}</div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#121214]/60">Speaks {c.languages.join(', ') || '—'}</span>
                      <div className="flex gap-2"><button onClick={() => message(c.id)} className="rounded-full border-[1.5px] border-[#121214] bg-white px-4 py-2 text-sm font-bold hover:bg-[#ECE8FF]">Message</button><button onClick={() => setBooking(c)} className="rounded-full bg-[#121214] px-5 py-2 text-sm font-bold text-white hover:bg-black">Book</button></div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {booking && <BookingDialog counsellor={booking} onClose={() => setBooking(null)} onBooked={() => { loadBookings(); }} />}
      {reviewing && <ReviewDialog bookingId={reviewing.id} counsellorName={reviewing.counsellorName} onClose={() => setReviewing(null)} onDone={loadBookings} />}
    </div>
  );
}
