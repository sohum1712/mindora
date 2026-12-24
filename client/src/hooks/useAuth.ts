import { useCallback, useEffect, useState } from 'react';

export type Role = 'student' | 'counsellor';
export type SessionUser = { _id?: string; id?: string; fullName: string; email: string; [k: string]: unknown };

export const getRole = (): Role | null => {
  const r = localStorage.getItem('userType');
  return r === 'student' || r === 'counsellor' ? r : null;
};

export const getStoredUser = (): SessionUser | null => {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
};

export const isLoggedIn = () => Boolean(localStorage.getItem('authToken') && getStoredUser() && getRole());

/** Merge fresh server fields into the locally stored user and notify listeners. */
export const updateStoredUser = (patch: Partial<SessionUser>) => {
  const next = { ...(getStoredUser() || {}), ...patch };
  localStorage.setItem('user', JSON.stringify(next));
  window.dispatchEvent(new Event('mindora:user'));
};

export function useAuth() {
  const [user, setUser] = useState<SessionUser | null>(getStoredUser);
  const [role, setRole] = useState<Role | null>(getRole);
  const refresh = useCallback(() => { setUser(getStoredUser()); setRole(getRole()); }, []);
  useEffect(() => {
    window.addEventListener('mindora:user', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('mindora:user', refresh); window.removeEventListener('storage', refresh); };
  }, [refresh]);
  return { user, role, isLoggedIn: Boolean(user && role && localStorage.getItem('authToken')), userId: String(user?._id ?? user?.id ?? '') };
}
