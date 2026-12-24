import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Loader2, PhoneOff, ShieldCheck, Video } from 'lucide-react';
import { toast } from 'sonner';
import Logo from '@/components/Logo';
import { api, apiMessage } from '@/utils/api';
import { useAuth } from '@/hooks/useAuth';

type Join = { room: string; sessionType: string; displayName: string; with: string; endsAt: string };

/** Hosted video room for a confirmed counselling session (opens 15 minutes before the start). */
export default function CallRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [join, setJoin] = useState<Join | null>(null);
  const [error, setError] = useState<{ message: string; opensAt?: string } | null>(null);
  const [left, setLeft] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    api.get(`/bookings/${id}/join`)
      .then((r) => setJoin(r.data))
      .catch((e) => setError({ message: apiMessage(e, 'Could not open the session'), opensAt: e.response?.data?.joinOpensAt }));
  }, [id]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const complete = async () => {
    try {
      await api.patch(`/bookings/${id}`, { action: 'complete' });
      toast.success('Session marked as completed');
      navigate('/sessions');
    } catch (e) { toast.error(apiMessage(e)); }
  };

  const back = role === 'counsellor' ? '/sessions' : '/student/sessions';
  const remaining = join ? Math.max(0, Math.floor((new Date(join.endsAt).getTime() - now) / 1000)) : 0;
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  if (error) {
    const opens = error.opensAt ? new Date(error.opensAt) : null;
    const wait = opens ? Math.max(0, opens.getTime() - now) : 0;
    return (
      <div className="grid min-h-screen place-items-center bg-[#EBE8FF] p-4">
        <div className="m-card max-w-md p-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#C6F135] border-[1.5px] border-[#121214]">
            {opens ? <Clock /> : <AlertCircle />}
          </div>
          <h1 className="text-2xl font-extrabold">{opens ? 'Not open yet' : 'Can’t open this session'}</h1>
          <p className="mt-2 text-sm text-[#121214]/70">{error.message}</p>
          {opens && wait > 0 && (
            <p className="mt-3 text-lg font-extrabold text-[#7C5CFC]">
              Opens in {Math.floor(wait / 3600000) > 0 ? `${Math.floor(wait / 3600000)}h ` : ''}{Math.floor((wait % 3600000) / 60000)}m
            </p>
          )}
          <button onClick={() => navigate(back)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#121214] px-6 py-3 text-sm font-bold text-white">
            <ArrowLeft size={16} /> Back to appointments
          </button>
        </div>
      </div>
    );
  }

  if (!join) {
    return <div className="grid min-h-screen place-items-center bg-[#EBE8FF]"><Loader2 className="animate-spin text-[#7C5CFC]" size={36} /></div>;
  }

  if (left) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#EBE8FF] p-4">
        <div className="m-card max-w-md p-8 text-center">
          <CheckCircle2 className="mx-auto text-[#14B8A6]" size={44} />
          <h1 className="mt-3 text-2xl font-extrabold">You left the session</h1>
          <p className="mt-2 text-sm text-[#121214]/70">
            {role === 'counsellor' ? 'When the session is finished you can mark it completed and add notes.' : 'After your counsellor completes the session you can leave a review.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={() => setLeft(false)} className="rounded-full border-[1.5px] border-[#121214] bg-white px-5 py-3 text-sm font-bold hover:bg-[#C6F135]">Rejoin</button>
            {role === 'counsellor' && <button onClick={complete} className="rounded-full bg-[#7C5CFC] px-5 py-3 text-sm font-bold text-white">Mark completed</button>}
            <button onClick={() => navigate(back)} className="rounded-full bg-[#121214] px-5 py-3 text-sm font-bold text-white">Back to appointments</button>
          </div>
        </div>
      </div>
    );
  }

  const src = `https://meet.jit.si/${join.room}#config.prejoinPageEnabled=false&config.startWithVideoMuted=${join.sessionType === 'Voice Call'}&userInfo.displayName=${encodeURIComponent(`"${join.displayName}"`)}&interfaceConfig.SHOW_JITSI_WATERMARK=false`;

  return (
    <div className="flex h-screen flex-col bg-[#121214]">
      <header className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <div className="flex items-center gap-4">
          <Logo tone="light" markOnly />
          <div className="leading-tight">
            <div className="flex items-center gap-2 text-sm font-extrabold"><Video size={15} /> Session with {join.with}</div>
            <div className="flex items-center gap-1 text-xs text-white/60"><ShieldCheck size={12} /> Private room · {join.sessionType}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold sm:flex"><Clock size={13} /> {mm}:{ss} left</span>
          <button onClick={() => setLeft(true)} className="flex items-center gap-2 rounded-full bg-[#E5484D] px-4 py-2 text-sm font-bold hover:brightness-110">
            <PhoneOff size={15} /> Leave
          </button>
        </div>
      </header>
      <iframe
        title="Counselling session"
        src={src}
        allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
        className="min-h-0 flex-1 border-0"
      />
    </div>
  );
}
