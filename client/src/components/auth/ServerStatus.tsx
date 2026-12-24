import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { API_BASE_URL } from '@/config';

/** Warns (and keeps retrying) when the backend isn't reachable — the usual cause of "Network error". */
export default function ServerStatus() {
  const [down, setDown] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let alive = true;
    const ping = async () => {
      setChecking(true);
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 4000);
        const r = await fetch(`${API_BASE_URL}/health`, { signal: ctrl.signal });
        clearTimeout(t);
        if (alive) setDown(!r.ok);
      } catch { if (alive) setDown(true); }
      finally { if (alive) setChecking(false); }
    };
    ping();
    const id = setInterval(ping, 5000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  if (!down) return null;
  return (
    <div role="alert" className="mb-5 rounded-2xl border-[1.5px] border-[#121214] bg-[#FFF3C4] p-4 text-sm">
      <div className="flex items-center gap-2 font-extrabold"><AlertTriangle size={16} /> Can’t reach the Mindora server {checking && <Loader2 size={14} className="animate-spin" />}</div>
      <p className="mt-1 text-[#121214]/75">
        The app is trying <code className="rounded bg-white/70 px-1">{API_BASE_URL}</code>. Start the backend with <code className="rounded bg-white/70 px-1">npm run dev</code> from the project folder, then this message disappears on its own.
      </p>
    </div>
  );
}
