export type Prefs = {
  notifications: { enabled: boolean; email: boolean; push: boolean; sound: boolean };
  appearance: { fontSize: number; language: string; reduceMotion: boolean };
  privacy: { dataCollection: boolean; analytics: boolean; activityStatus: boolean; showInCommunity: boolean };
};

export const defaultPrefs: Prefs = {
  notifications: { enabled: true, email: true, push: true, sound: true },
  appearance: { fontSize: 16, language: 'en-US', reduceMotion: false },
  privacy: { dataCollection: false, analytics: true, activityStatus: true, showInCommunity: true },
};

export const mergePrefs = (p?: Partial<Prefs> | null): Prefs => ({
  notifications: { ...defaultPrefs.notifications, ...(p?.notifications || {}) },
  appearance: { ...defaultPrefs.appearance, ...(p?.appearance || {}) },
  privacy: { ...defaultPrefs.privacy, ...(p?.privacy || {}) },
});

/** Applies appearance preferences to the document. */
export const applyPrefs = (p: Prefs) => {
  document.documentElement.style.setProperty('--user-font', `${p.appearance.fontSize}px`);
  document.documentElement.classList.toggle('reduce-motion', p.appearance.reduceMotion);
  localStorage.setItem('mindora:prefs', JSON.stringify(p));
};

export const loadStoredPrefs = (): Prefs => {
  try { return mergePrefs(JSON.parse(localStorage.getItem('mindora:prefs') || 'null')); } catch { return defaultPrefs; }
};
