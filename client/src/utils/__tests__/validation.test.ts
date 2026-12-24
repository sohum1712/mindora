import { describe, expect, it } from 'vitest';
import { ageFrom, isEmail, isPhone, passwordProblem, passwordScore } from '../validation';

describe('isEmail', () => {
  it.each(['a@b.co', 'student.demo@mindora.app', ' padded@x.io '])('accepts %s', (v) => expect(isEmail(v)).toBe(true));
  it.each(['', 'plain', 'a@b', 'a b@c.io', '@x.io', 'a@.io'])('rejects "%s"', (v) => expect(isEmail(v)).toBe(false));
});

describe('passwordProblem', () => {
  it('requires 8+ characters', () => expect(passwordProblem('Ab1')).toMatch(/8 characters/));
  it('requires a letter and a number', () => {
    expect(passwordProblem('abcdefgh')).toMatch(/letter and one number/);
    expect(passwordProblem('12345678')).toMatch(/letter and one number/);
  });
  it('accepts a valid password (incl. the demo password)', () => {
    expect(passwordProblem('Demo@1234')).toBe('');
    expect(passwordProblem('longenough1')).toBe('');
  });
});

describe('passwordScore', () => {
  it('grows with strength', () => {
    expect(passwordScore('abc')).toBe(0);
    expect(passwordScore('abcdefgh1')).toBeLessThan(passwordScore('Abcdefgh1!'));
    expect(passwordScore('Abcdefgh1!')).toBe(4);
  });
});

describe('isPhone', () => {
  it('accepts common formats', () => { expect(isPhone('+91 98765 43210')).toBe(true); expect(isPhone('(022) 1234-5678')).toBe(true); });
  it('rejects letters and short numbers', () => { expect(isPhone('abc')).toBe(false); expect(isPhone('123')).toBe(false); });
});

describe('ageFrom', () => {
  it('computes whole years', () => {
    const y = new Date(); y.setFullYear(y.getFullYear() - 20); y.setDate(y.getDate() - 2);
    expect(ageFrom(y.toISOString().slice(0, 10))).toBe(20);
  });
  it('returns -1 for invalid dates', () => expect(ageFrom('nope')).toBe(-1));
});
