import { describe, expect, it } from 'vitest';
import { REMINDER_TIMES } from '../config/plan';
import { DEFAULT_WORD_TIMES, isTime, normalizeWordTimes, resolveWordTimes, validateWordTimes } from './wordTimes';

describe('שעות סבבי המילים', () => {
  it('ברירת המחדל היא ארבע שעות תקינות מקובץ ההגדרות', () => {
    expect(DEFAULT_WORD_TIMES).toEqual(REMINDER_TIMES.words);
    expect(DEFAULT_WORD_TIMES).toHaveLength(4);
    expect(DEFAULT_WORD_TIMES.every(isTime)).toBe(true);
  });

  it('isTime: פורמט HH:MM בלבד', () => {
    for (const ok of ['00:00', '08:05', '23:59']) expect(isTime(ok)).toBe(true);
    for (const bad of ['', '8:00', '24:00', '12:60', '12:5', 'ab:cd', 5, null, undefined]) expect(isTime(bad)).toBe(false);
  });

  it('normalizeWordTimes: ממיין, ודוחה קלט לא תקין', () => {
    expect(normalizeWordTimes(['21:00', '08:30', '13:00', '17:15'])).toEqual(['08:30', '13:00', '17:15', '21:00']);
    expect(normalizeWordTimes(['08:00', '13:00', '17:00'])).toBeUndefined(); // שלוש
    expect(normalizeWordTimes(['08:00', '13:00', '17:00', 'x'])).toBeUndefined();
    expect(normalizeWordTimes('08:00')).toBeUndefined();
    expect(normalizeWordTimes(null)).toBeUndefined();
  });

  it('validateWordTimes: תקין ממוין, חסר או כפול ← שגיאה בעברית', () => {
    expect(validateWordTimes(['10:00', '09:00', '14:30', '20:00'])).toEqual({ ok: true, times: ['09:00', '10:00', '14:30', '20:00'] });
    const empty = validateWordTimes(['10:00', '', '14:30', '20:00']);
    expect(empty.ok).toBe(false);
    const dup = validateWordTimes(['10:00', '10:00', '14:30', '20:00']);
    expect(dup).toEqual({ ok: false, error: 'יש שתי שעות זהות. לכל סבב שעה אחרת.' });
  });

  it('resolveWordTimes: ברירת מחדל כשלא נשמר, ועותק כשנשמר', () => {
    expect(resolveWordTimes(undefined)).toEqual([...REMINDER_TIMES.words]);
    const stored = ['09:00', '12:00', '16:00', '22:00'];
    const got = resolveWordTimes(stored);
    expect(got).toEqual(stored);
    expect(got).not.toBe(stored);
  });
});
