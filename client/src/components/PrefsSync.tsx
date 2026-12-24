import { useEffect } from 'react';
import { api } from '@/utils/api';
import { useAuth } from '@/hooks/useAuth';
import { applyPrefs, loadStoredPrefs, mergePrefs } from '@/utils/prefs';

/** Applies saved appearance preferences on load and refreshes them from the server after login. */
export default function PrefsSync() {
  const { isLoggedIn, userId } = useAuth();
  useEffect(() => { applyPrefs(loadStoredPrefs()); }, []);
  useEffect(() => {
    if (!isLoggedIn) return;
    api.get('/me').then((r) => applyPrefs(mergePrefs(r.data.preferences))).catch(() => undefined);
  }, [isLoggedIn, userId]);
  return null;
}
