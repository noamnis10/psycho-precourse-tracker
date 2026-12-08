import { describe, expect, it } from 'vitest';
import { addExtra, normalizeState, setWordTimes, togglePart, toggleReviewed, toggleRound, toggleText } from './progress';

describe('normalizeState: נתונים פגומים לא מפילים', () => {
  it('ערכים שאינם אובייקט מחזירים מצב ריק', () => {
    for (const bad of [null, undefined, 5, 'x', [], true]) {
      const s = normalizeState(bad);
      expect(s.done).toEqual({});
      expect(s.words).toEqual({});
    }
  });

  it('שדות חסרים (מצב ישן) מושלמים', () => {
    const s = normalizeState({ v: 1, done: { '1:study': '2026-12-08' } });
    expect(s.done).toEqual({ '1:study': '2026-12-08' });
    expect(s.reviewed).toEqual({});
    expect(s.extra).toEqual({});
  });

  it('ערכים פגומים נזרקים והתקינים נשמרים', () => {
    const s = normalizeState({
      done: { '1:study': '2026-12-08', '2:study': 'לא תאריך', '3:study': 5 },
      words: { '2026-12-08': [true, false], '2026-12-09': 'x', 'לא-תאריך': [true] },
      texts: { '2026-12-08': true, '2026-12-09': 'yes' },
      extra: { '2026-12-08': 2, '2026-12-09': -1, '2026-12-10': 1.5 },
      reviewed: { '4': '2027-01-21', abc: '2027-01-21' },
      updatedAt: 'לא תאריך',
    });
    expect(s.done).toEqual({ '1:study': '2026-12-08' });
    expect(s.words).toEqual({ '2026-12-08': [true, false, false, false] }); // מושלם ל-4 סבבים
    expect(s.texts).toEqual({ '2026-12-08': true });
    expect(s.extra).toEqual({ '2026-12-08': 2 });
    expect(s.reviewed).toEqual({ '4': '2027-01-21' });
    expect(s.updatedAt).toBe(new Date(0).toISOString());
  });

  it('מצב תקין עובר כמו שהוא', () => {
    const good = {
      v: 1 as const,
      done: { '8:study': '2026-12-10' },
      words: { '2026-12-10': [true, true, false, true] },
      texts: { '2026-12-10': true },
      extra: { '2026-12-10': 1 },
      reviewed: { '3': '2027-01-20' },
      updatedAt: '2026-12-10T08:00:00.000Z',
    };
    expect(normalizeState(good)).toEqual(good);
  });
});

describe('שעות סבבי המילים בהתקדמות', () => {
  const empty = normalizeState(null);
  it('בלי שעות שמורות: wordTimes חסר (ברירת מחדל)', () => {
    expect(empty.wordTimes).toBeUndefined();
  });
  it('setWordTimes שומר שעות ממוינות, ו-null מחזיר לברירת המחדל', () => {
    const a = setWordTimes(empty, ['21:00', '09:30', '13:00', '17:15']);
    expect(a.wordTimes).toEqual(['09:30', '13:00', '17:15', '21:00']);
    expect(setWordTimes(a, null).wordTimes).toBeUndefined();
    expect(a.updatedAt > empty.updatedAt).toBe(true);
  });
  it('שעות שנשמרו שורדות נירמול, ושעות פגומות נזרקות', () => {
    const saved = setWordTimes(empty, ['09:30', '13:00', '17:15', '21:00']);
    expect(normalizeState(JSON.parse(JSON.stringify(saved))).wordTimes).toEqual(['09:30', '13:00', '17:15', '21:00']);
    expect(normalizeState({ wordTimes: ['09:30', '13:00', '17:15'] }).wordTimes).toBeUndefined();
    expect(normalizeState({ wordTimes: ['09:30', '13:00', '17:15', '25:00'] }).wordTimes).toBeUndefined();
  });
});

describe('פעולות סימון', () => {
  const empty = normalizeState(null);
  it('toggleRound מחליף סבב אחד ושומר 4 ערכים', () => {
    const a = toggleRound(empty, '2026-12-08', 2);
    expect(a.words['2026-12-08']).toEqual([false, false, true, false]);
    expect(toggleRound(a, '2026-12-08', 2).words['2026-12-08']).toEqual([false, false, false, false]);
  });
  it('togglePart רושם תאריך ומבטל בלחיצה שנייה', () => {
    const a = togglePart(empty, '3:study', '2026-12-09');
    expect(a.done['3:study']).toBe('2026-12-09');
    expect('3:study' in togglePart(a, '3:study', '2026-12-09').done).toBe(false);
  });
  it('toggleText, toggleReviewed ו-addExtra', () => {
    expect(toggleText(empty, '2026-12-08').texts['2026-12-08']).toBe(true);
    expect(toggleReviewed(empty, 4, '2027-01-21').reviewed['4']).toBe('2027-01-21');
    expect(addExtra(addExtra(empty, '2026-12-08'), '2026-12-08').extra['2026-12-08']).toBe(2);
  });
  it('כל פעולה מעדכנת updatedAt ולא משנה את המקור', () => {
    const a = togglePart(empty, '1:study', '2026-12-08');
    expect(a.updatedAt > empty.updatedAt).toBe(true);
    expect(empty.done).toEqual({});
  });
});
