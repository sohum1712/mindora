import { Loader2 } from 'lucide-react';

export default function PageLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm font-semibold text-[#121214]/60">
      <Loader2 className="animate-spin text-[#7C5CFC]" size={20} /> {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="m-card flex flex-col items-center gap-3 p-8 text-center">
      <p className="text-sm font-semibold text-[#B4232A]">{message}</p>
      {onRetry && <button onClick={onRetry} className="rounded-full bg-[#121214] px-5 py-2 text-sm font-bold text-white">Try again</button>}
    </div>
  );
}
