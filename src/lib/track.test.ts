import { describe, expect, it } from 'vitest';
import type { PlanDates } from './pace';
import { activeDays, buildTrack, studyDayNumber, trackIndex, type ActivityInput } from './track';

const dates: PlanDates = {
  start: '2026-12-08',
  mathEnd: '2027-01-19',
  bufferStart: '2027-01-20',
  bufferEnd: '2027-01-23',
  courseStart: '2027-01-24',
};
const none: ActivityInput = { words: {}, texts: {}, done: {}, reviewed: {} };

describe('מסלול הימים', () => {
  const track = buildTrack('2026-12-10', none, dates);
  const count = (k: string) => track.filter((c) => c.kind === k).length;

  it('48 ימים: 37 לימוד, 7 שבתות, 3 חזרה ויום הקורס', () => {
    expect(track).toHaveLength(48);
    expect(count('study')).toBe(37);
    expect(count('rest')).toBe(7); // 6 בתקופת הלימוד + 23.1
    expect(count('review')).toBe(3);
    expect(count('course')).toBe(1);
    expect(track[0].date).toBe('2026-12-08');
    expect(track[47].date).toBe('2027-01-24');
  });

  it('שבת היא rest, ו-23.1 (שבת בבאפר) גם', () => {
    expect(track.find((c) => c.date === '2026-12-12')?.kind).toBe('rest');
    expect(track.find((c) => c.date === '2027-01-23')?.kind).toBe('rest');
    expect(track.find((c) => c.date === '2027-01-20')?.kind).toBe('review');
  });

  it('מצבי יום: היום, עתיד, ועבר בלי סימון הוא idle (לא כישלון)', () => {
    expect(track.find((c) => c.date === '2026-12-10')?.state).toBe('today');
    expect(track.find((c) => c.date === '2026-12-11')?.state).toBe('future');
    expect(track.find((c) => c.date === '2026-12-09')?.state).toBe('idle');
  });

  it('יום עם סימון (מילים, טקסט, חלק או חזרתי) הוא active', () => {
    const activity: ActivityInput = {
      words: { '2026-12-08': [true, false, false, false], '2026-12-09': [false, false, false, false] },
      texts: { '2026-12-09': true },
      done: { '3:study': '2026-12-10' },
      reviewed: {},
    };
    expect([...activeDays(activity)].sort()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    const t = buildTrack('2026-12-11', activity, dates);
    expect(t.filter((c) => c.state === 'active').map((c) => c.date)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
  });

  it('לפני ההתחלה הכול עתיד, ואחרי הקורס הכול עבר', () => {
    expect(buildTrack('2026-12-07', none, dates).every((c) => c.state === 'future')).toBe(true);
    expect(buildTrack('2027-02-01', none, dates).every((c) => c.state === 'idle')).toBe(true);
  });
});

describe('אינדקס ומספר יום לימוד', () => {
  it('אינדקס במסלול', () => {
    expect(trackIndex('2026-12-08', dates)).toBe(0);
    expect(trackIndex('2027-01-19', dates)).toBe(42);
    expect(trackIndex('2027-01-24', dates)).toBe(47);
    expect(trackIndex('2026-12-07', dates)).toBe(-1);
  });
  it('יום לימוד N מתוך 37, ובשבת/מחוץ לטווח null', () => {
    expect(studyDayNumber('2026-12-08', dates)).toEqual({ n: 1, of: 37 });
    expect(studyDayNumber('2026-12-13', dates)).toEqual({ n: 5, of: 37 });
    expect(studyDayNumber('2027-01-19', dates)).toEqual({ n: 37, of: 37 });
    expect(studyDayNumber('2026-12-12', dates)).toBeNull();
    expect(studyDayNumber('2027-01-21', dates)).toBeNull();
  });
});
