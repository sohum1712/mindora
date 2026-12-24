import { useState } from 'react';
import { Loader2, Star, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, apiMessage } from '@/utils/api';

export default function ReviewDialog({ bookingId, counsellorName, onClose, onDone }: { bookingId: string; counsellorName: string; onClose: () => void; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [review, setReview] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!rating) { toast.error('Please choose a star rating'); return; }
    setBusy(true);
    try {
      await api.post(`/bookings/${bookingId}/review`, { rating, review });
      toast.success('Thanks for your feedback!'); onDone(); onClose();
    } catch (e) { toast.error(apiMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#121214]/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-[2rem] border-[1.5px] border-[#121214] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between"><h2 className="text-xl font-extrabold">How was your session with {counsellorName}?</h2><button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-[#ECE8FF]"><X size={18} /></button></div>
        <div className="my-5 flex justify-center gap-2" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>
              <Star size={36} className={n <= (hover || rating) ? 'text-amber-400' : 'text-[#121214]/20'} fill={n <= (hover || rating) ? '#FBBF24' : 'none'} />
            </button>
          ))}
        </div>
        <textarea value={review} onChange={(e) => setReview(e.target.value)} maxLength={1000} rows={4} placeholder="Share what helped (optional) — your counsellor sees this with your initials only."
          className="w-full resize-none rounded-xl border-[1.5px] border-[#121214]/20 p-3 text-sm focus:border-[#7C5CFC] focus:outline-none" />
        <button onClick={submit} disabled={busy} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#121214] py-3 text-sm font-bold text-white disabled:opacity-60">{busy && <Loader2 size={15} className="animate-spin" />} Submit review</button>
      </div>
    </div>
  );
}
