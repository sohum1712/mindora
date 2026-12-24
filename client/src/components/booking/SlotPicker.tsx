import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api, apiMessage } from '@/utils/api';
import { dayKey, fmtDate, fmtTime } from '@/utils/format';

type Slot = { startsAt: string; durationMinutes: number; available: boolean };

/** Day strip + time grid for a counsellor's real, still-free slots. */
export default function SlotPicker({ counsellorId, value, onChange }: { counsellorId: string; value: string; onChange: (iso: string) => void }) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [day, setDay] = useState('');

  useEffect(() => {
    let alive = true;
    setSlots(null); setError('');
    api.get(`/counsellors/${counsellorId}/slots?days=14`)
      .then((r) => { if (alive) { setSlots(r.data.slots); setMessage(r.data.message || ''); } })
      .catch((e) => alive && setError(apiMessage(e, 'Could not load availability')));
    return () => { alive = false; };
  }, [counsellorId]);

  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    (slots || []).forEach((s) => { const k = dayKey(s.startsAt); map.set(k, [...(map.get(k) || []), s]); });
    return [...map.entries()].map(([k, list]) => ({ key: k, list, free: list.filter((s) => s.available).length }));
  }, [slots]);

  useEffect(() => {
    if (!day && days.length) setDay((days.find((d) => d.free > 0) || days[0]).key);
  }, [days, day]);

  if (error) return <p className="rounded-xl bg-[#E5484D]/10 p-3 text-sm font-semibold text-[#B4232A]">{error}</p>;
  if (!slots) return <div className="flex items-center gap-2 py-6 text-sm text-[#121214]/60"><Loader2 className="animate-spin" size={16} /> Loading availability…</div>;
  if (!days.length) return <p className="rounded-xl bg-[#F3F0FF] p-4 text-sm text-[#121214]/70">{message || 'No working days in the next two weeks.'}</p>;

  const current = days.find((d) => d.key === day) || days[0];
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => {
          const active = d.key === current.key;
          const first = d.list[0].startsAt;
          return (
            <button key={d.key} type="button" onClick={() => setDay(d.key)} disabled={d.free === 0}
              className={`shrink-0 rounded-2xl border-[1.5px] border-[#121214] px-4 py-2 text-center leading-tight transition ${active ? 'bg-[#121214] text-white' : d.free === 0 ? 'bg-[#F3F0FF] opacity-40' : 'bg-white hover:bg-[#C6F135]'}`}>
              <div className="text-[11px] font-bold uppercase opacity-70">{fmtDate(first, { weekday: 'short' })}</div>
              <div className="text-lg font-extrabold">{new Date(first).getDate()}</div>
              <div className="text-[11px] opacity-70">{fmtDate(first, { month: 'short' })}</div>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {current.list.map((s) => {
          const selected = value === s.startsAt;
          return (
            <button key={s.startsAt} type="button" disabled={!s.available} onClick={() => onChange(s.startsAt)}
              className={`rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-bold transition ${selected ? 'border-[#121214] bg-[#C6F135]' : s.available ? 'border-[#121214]/30 bg-white hover:border-[#121214]' : 'border-transparent bg-[#F3F0FF] text-[#121214]/30 line-through'}`}>
              {fmtTime(s.startsAt)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
