export type Errors<T extends string = string> = Partial<Record<T, string>>;

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Returns a message when the password is too weak, otherwise ''. */
export const passwordProblem = (v: string): string => {
  if (v.length < 8) return 'Use at least 8 characters';
  if (!/[a-zA-Z]/.test(v) || !/\d/.test(v)) return 'Include at least one letter and one number';
  return '';
};

/** 0–4 score for the strength meter. */
export const passwordScore = (v: string): number => {
  let s = 0;
  if (v.length >= 8) s++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^a-zA-Z0-9]/.test(v) || v.length >= 12) s++;
  return s;
};

export const isPhone = (v: string) => /^[+()\d\s-]{7,18}$/.test(v.trim());

export const ageFrom = (iso: string): number => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return -1;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a;
};
