import { describe, expect, it } from 'vitest';
import { dayKey, initials, timeUntil } from '../format';
import { defaultPrefs, mergePrefs } from '../prefs';

describe('format helpers', () => {
  it('initials', () => {
    expect(initials('Meera Shah')).toBe('MS');
    expect(initials('  ')).toBe('M');
    expect(initials('a b c d')).toBe('AB');
  });
  it('dayKey uses the local calendar day', () => expect(dayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05'));
  it('timeUntil', () => {
    expect(timeUntil(new Date(Date.now() - 1000))).toBe('now');
    expect(timeUntil(new Date(Date.now() + 10 * 60000 + 5000))).toBe('in 10 min');
    expect(timeUntil(new Date(Date.now() + 5 * 3600000))).toBe('in 5 h');
    expect(timeUntil(new Date(Date.now() + 5 * 86400000))).toBe('in 5 days');
  });
});

describe('mergePrefs', () => {
  it('fills missing values with defaults', () => expect(mergePrefs(null)).toEqual(defaultPrefs));
  it('keeps provided values and defaults the rest', () => {
    const p = mergePrefs({ appearance: { fontSize: 20 } } as never);
    expect(p.appearance.fontSize).toBe(20);
    expect(p.appearance.reduceMotion).toBe(false);
    expect(p.notifications.enabled).toBe(true);
  });
});
