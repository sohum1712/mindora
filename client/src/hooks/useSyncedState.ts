import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/utils/api';

/**
 * useState that persists to the signed-in user's account (GET/PUT /me/data/:key).
 * Existing browser-only data under `legacyKey` is migrated to the account the first time.
 */
export function useSyncedState<T>(key: string, initial: T, legacyKey?: string): [T, Dispatch<SetStateAction<T>>, { ready: boolean; saving: boolean; error: boolean }] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await api.get(`/me/data/${key}`);
        let v: T | null = data.value;
        if (v == null && legacyKey) {
          try { const old = localStorage.getItem(legacyKey); if (old) { v = JSON.parse(old); await api.put(`/me/data/${key}`, { value: v }); localStorage.removeItem(legacyKey); } } catch { /* ignore */ }
        }
        if (alive && v != null) setValue(v);
      } catch { if (alive) setError(true); }
      finally { if (alive) { loaded.current = true; setReady(true); } }
    })();
    return () => { alive = false; };
  }, [key, legacyKey]);

  const persist = useCallback((v: T) => {
    clearTimeout(timer.current);
    setSaving(true);
    timer.current = setTimeout(async () => {
      try { await api.put(`/me/data/${key}`, { value: v }); setError(false); } catch { setError(true); }
      finally { setSaving(false); }
    }, 500);
  }, [key]);

  const set: Dispatch<SetStateAction<T>> = useCallback((next) => {
    setValue((prev) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
      if (loaded.current) persist(v);
      return v;
    });
  }, [persist]);

  return [value, set, { ready, saving, error }];
}
