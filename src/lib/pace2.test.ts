import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../config/plan';
import { addDays } from './dates';
import { chapterStatus, computePace, computeToday, hasVariedWeights, reviewOrder, type DoneMap, type PlanDates } from './pace';
import { buildParts } from './weights';

const dates: PlanDates = { start: '2026-12-08', mathEnd: '2027-01-19', bufferStart: '2027-01-20', bufferEnd: '2027-01-23', courseStart: '2027-01-24' };

// עותק קבוע של נתוני הפרקים (לא נקרא מהקובץ החי, כדי שעדכון מספרים לא ישבור את הבדיקה)
// [לימוד, תרגול]. 0 = אין חלק כזה בפרק.
const PAGES: [number, number][] = [
  [17, 18], [30, 17], [22, 7], [15, 18], [9, 0], [7, 2], [29, 4], [23, 9], [0, 2], [14, 5], [11, 4],
  [15, 6], [25, 4], [17, 6], [24, 5], [26, 0], [11, 4], [15, 4], [22, 12], [8, 1], [11, 4], [15, 5],
];
const real = buildParts(CHAPTERS.map((c, i) => ({ ...c, pages: PAGES[i][0], practicePages: PAGES[i][1] })));

describe('פרק שהוא תרגול בלבד (pages: 0)', () => {
  const ch9 = real.filter((p) => p.chapterId === 9);
  it('אין לו חלק לימוד, רק תרגול במשקל העמודים שלו', () => {
    expect(ch9.map((p) => [p.kind, p.weight])).toEqual([['practice', 2]]);
    expect(real.some((p) => p.key === '9:study')).toBe(false);
  });
  it('הוא נחשב הושלם כשהתרגול סומן', () => {
    expect(chapterStatus(ch9, {})).toBe('none');
    expect(chapterStatus(ch9, { '9:practice': '2026-12-20' })).toBe('done');
  });
  it('41 חלקים: 21 לימוד ו-20 תרגול, ומשקל כולל 503', () => {
    expect(real).toHaveLength(41);
    expect(real.filter((p) => p.kind === 'study')).toHaveLength(21);
    expect(real.filter((p) => p.kind === 'practice')).toHaveLength(20);
    expect(real.reduce((s, p) => s + p.weight, 0)).toBe(503);
  });
  it('בסדר חזרה הוא מופיע כלא גמור עד שהתרגול סומן', () => {
    expect(reviewOrder(real, {}).find((i) => i.chapterId === 9)?.status).toBe('none');
    expect(reviewOrder(real, { '9:practice': 'x' }).find((i) => i.chapterId === 9)?.status).toBe('done');
  });
});

describe('עיגול הרשימה היומית', () => {
  it('משקלים שונים ← עיגול לגבול הקרוב. משקלים שווים ← כלפי מעלה', () => {
    expect(hasVariedWeights(real)).toBe(true);
    expect(hasVariedWeights(buildParts(CHAPTERS.map((c) => ({ ...c, pages: null, practicePages: null }))))).toBe(false);
  });

  it('היום הראשון עם הנתונים: חלק אחד גדול (משוואות לימוד, 17) ולא שניים', () => {
    const plan = computeToday({ today: '2026-12-08', parts: real, done: {}, dates });
    expect(plan.targetWeight).toBeCloseTo(503 / 37, 6);
    expect(plan.targetParts.map((p) => p.key)).toEqual(['1:study']);
  });

  it('הכלל עצמו: חלק קטן נאסף כשמחציתו נכנסת ביעד, וחלק גדול שלא נכנס נדחה ליום אחר', () => {
    // 3 ימי לימוד (שלישי-חמישי), משקלים [10, 3, 30, 5, 2] ← יעד יום ראשון 50/3 = 16.7
    const short: PlanDates = { ...dates, mathEnd: '2026-12-10' };
    const chapters = CHAPTERS.slice(0, 5).map((c, i) => ({ ...c, pages: [10, 3, 30, 5, 2][i], practicePages: 0 }));
    const parts = buildParts(chapters);
    const plan = computeToday({ today: '2026-12-08', parts, done: {}, dates: short });
    expect(plan.targetWeight).toBeCloseTo(50 / 3, 6);
    // 10, ואז 3 (מחציתו נכנסת: 10+1.5 ≤ 16.7). 30 לא נכנס (13+15 > 16.7)
    expect(plan.targetParts.map((p) => p.key)).toEqual(['1:study', '2:study']);
  });

  /** מדמה מי שעושה בדיוק את מה שהרשימה מבקשת כל יום */
  function simulate() {
    const done: DoneMap = {};
    const days: number[] = [];
    const lags: number[] = [];
    let finish = '';
    for (let d = dates.start; d <= dates.mathEnd; d = addDays(d, 1)) {
      const plan = computeToday({ today: d, parts: real, done, dates });
      if (plan.saturday) continue;
      plan.targetParts.forEach((p) => (done[p.key] = d));
      days.push(plan.targetParts.reduce((s, p) => s + p.weight, 0));
      lags.push(computePace(d, real, done, dates).lagDays);
      if (!finish && Object.keys(done).length === real.length) finish = d;
    }
    return { days, lags, finish };
  }

  it('מי שעוברת על הרשימה כל יום מסיימת עד 19.1 (לא מאוחר, ולא 12 ימים מוקדם)', () => {
    const { finish } = simulate();
    expect(finish >= '2027-01-15' && finish <= '2027-01-19').toBe(true);
  });

  it('העומס היומי הממוצע קרוב ליעד (13.6), ולא מוכפל', () => {
    const active = simulate().days.filter((x) => x > 0);
    const mean = active.reduce((s, x) => s + x, 0) / active.length;
    expect(mean).toBeGreaterThan(13);
    expect(mean).toBeLessThan(15);
    expect(Math.max(...active)).toBeLessThanOrEqual(31);
  });

  it('לא מופיע "מאחור" למי שעושה את מה שהרשימה מבקשת', () => {
    expect(Math.max(...simulate().lags)).toBeLessThan(0.5);
  });
});
