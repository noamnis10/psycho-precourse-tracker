import { describe, expect, it } from 'vitest';
import { fullDays, textsRead, wordsStreak, type WordsMap } from './streaks';
import { todayKey, isSaturday, studyDaysBetween, addDays } from './dates';

const r = (n: number): boolean[] => [0, 1, 2, 3].map((i) => i < n);

describe('רצף מילים', () => {
  it('ספירת ימים ברציפות עם לפחות סבב אחד', () => {
    const words: WordsMap = { '2026-12-08': r(1), '2026-12-09': r(4), '2026-12-10': r(2) };
    expect(wordsStreak(words, '2026-12-10')).toBe(3);
  });

  it('יום בלי סבבים שובר את הרצף', () => {
    const words: WordsMap = { '2026-12-08': r(1), '2026-12-10': r(1) };
    expect(wordsStreak(words, '2026-12-10')).toBe(1);
  });

  it('היום עוד בלי סבב: הרצף נספר עד אתמול ולא נשבר', () => {
    const words: WordsMap = { '2026-12-08': r(1), '2026-12-09': r(1) };
    expect(wordsStreak(words, '2026-12-10')).toBe(2);
    expect(wordsStreak(words, '2026-12-11')).toBe(0);
  });

  it('שבת נספרת כיום רגיל לרצף', () => {
    const words: WordsMap = { '2026-12-11': r(1), '2026-12-12': r(1), '2026-12-13': r(1) };
    expect(wordsStreak(words, '2026-12-13')).toBe(3);
  });
});

describe('ימים מלאים וטקסטים', () => {
  it('ימים מלאים הם רק 4/4', () => {
    expect(fullDays({ a: r(4), b: r(3), c: r(4) })).toBe(2);
  });
  it('מונה טקסטים מצטבר', () => {
    expect(textsRead({ a: true, b: true, c: false })).toBe(2);
  });
});

describe('תאריכים ואזור זמן ירושלים', () => {
  it('23:30 UTC בחורף כבר יום הבא בירושלים', () => {
    expect(todayKey(new Date('2026-12-08T22:30:00Z'))).toBe('2026-12-09');
    expect(todayKey(new Date('2026-12-08T21:30:00Z'))).toBe('2026-12-08');
  });
  it('שבתות ופעולות תאריך', () => {
    expect(isSaturday('2026-12-12')).toBe(true);
    expect(isSaturday('2026-12-08')).toBe(false);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(studyDaysBetween('2026-12-08', '2027-01-19')).toBe(37);
  });
});
