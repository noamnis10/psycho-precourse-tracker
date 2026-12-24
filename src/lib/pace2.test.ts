import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../config/plan';
import { addDays } from './dates';
import { chapterStatus, computePace, computeToday, hasVariedWeights, packDay, reviewOrder, type DoneMap, type PlanDates } from './pace';
import { buildParts } from './weights';

const dates: PlanDates = { start: '2026-12-08', mathEnd: '2027-01-19', bufferStart: '2027-01-20', bufferEnd: '2027-01-23', courseStart: '2027-01-24' };

// עותק קבוע של נתוני הפרקים (לא נקרא מהקובץ החי, כדי שעדכון מספרים לא ישבור את הבדיקה)
// [מבוא, תרגול]. 0 = אין חלק כזה בפרק.
const PAGES: [number, number][] = [
  [17, 18], [30, 17], [22, 7], [15, 18], [9, 0], [7, 2], [29, 4], [23, 9], [0, 2], [14, 5], [11, 4],
  [15, 6], [25, 4], [17, 6], [24, 5], [26, 0], [11, 4], [15, 4], [22, 12], [8, 1], [11, 4], [15, 5],
];
const real = buildParts(CHAPTERS.map((c, i) => ({ ...c, pages: PAGES[i][0], practicePages: PAGES[i][1] })));

describe('פרק שהוא תרגול בלבד (pages: 0)', () => {
  const ch9 = real.filter((p) => p.chapterId === 9);
  it('אין לו חלק מבוא, רק תרגול במשקל העמודים שלו', () => {
    expect(ch9.map((p) => [p.kind, p.weight])).toEqual([['practice', 2]]);
    expect(real.some((p) => p.key === '9:study')).toBe(false);
  });
  it('הוא נחשב הושלם כשהתרגול סומן', () => {
    expect(chapterStatus(ch9, {})).toBe('none');
    expect(chapterStatus(ch9, { '9:practice': '2026-12-20' })).toBe('done');
  });
  it('41 חלקים: 21 מבוא ו-20 תרגול, ומשקל כולל 503', () => {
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

describe('"פרק ביום": מילוי הרשימה עד תקרה', () => {
  it('משקלים שונים ← מצב נתונים (תקרה), משקלים שווים ← מצב ללא נתונים', () => {
    expect(hasVariedWeights(real)).toBe(true);
    expect(hasVariedWeights(buildParts(CHAPTERS.map((c) => ({ ...c, pages: null, practicePages: null }))))).toBe(false);
  });

  it('היום הראשון: חלק אחד (משוואות מבוא, 17), כי התרגול (18) כבר לא נכנס בתקרה 30', () => {
    const plan = computeToday({ today: '2026-12-08', parts: real, done: {}, dates });
    expect(plan.targetWeight).toBe(30);
    expect(plan.targetParts.map((p) => p.key)).toEqual(['1:study']);
  });

  it('הכלל עצמו: חלק קטן נכנס אם יש מקום, וחלק גדול שלא נכנס נדחה ליום אחר', () => {
    const parts = buildParts(CHAPTERS.slice(0, 5).map((c, i) => ({ ...c, pages: [10, 3, 30, 5, 2][i], practicePages: 0 })));
    expect(packDay(parts, 30).map((p) => p.weight)).toEqual([10, 3]); // 13 + 30 > 30
    expect(packDay(parts.slice(2), 30).map((p) => p.weight)).toEqual([30]); // 30 + 5 > 30
    expect(packDay(parts.slice(3), 30).map((p) => p.weight)).toEqual([5, 2]);
    expect(packDay(parts.slice(2), 20).map((p) => p.weight)).toEqual([30]); // לפחות חלק אחד גם מעל התקרה
  });

  /** מדמה מי שעושה בדיוק את מה שהרשימה מבקשת כל יום */
  function simulate() {
    const done: DoneMap = {};
    const lists: { d: string; keys: string[]; weight: number }[] = [];
    const lags: number[] = [];
    let finish = '';
    for (let d = dates.start; d <= dates.mathEnd; d = addDays(d, 1)) {
      const plan = computeToday({ today: d, parts: real, done, dates });
      if (plan.saturday) continue;
      plan.targetParts.forEach((p) => (done[p.key] = d));
      lists.push({ d, keys: plan.targetParts.map((p) => p.key), weight: plan.targetParts.reduce((s, p) => s + p.weight, 0) });
      lags.push(computePace(d, real, done, dates).lagDays);
      if (!finish && Object.keys(done).length === real.length) finish = d;
    }
    return { lists: lists.filter((x) => x.weight > 0), lags, finish };
  }

  it('הימים הראשונים: פרק מתפצל (1 ו-2), ופרק 3 (29 עמ׳) יום שלם', () => {
    const { lists } = simulate();
    expect(lists.slice(0, 5).map((x) => x.keys)).toEqual([
      ['1:study'], // 8.12
      ['1:practice'], // 9.12
      ['2:study'], // 10.12 (30 עמ׳)
      ['2:practice'], // 11.12 (17)
      ['3:study', '3:practice'], // 13.12 (22+7=29), 12.12 שבת
    ]);
  });

  it('פרקים קצרים משתלבים: כמה חלקים באותו יום', () => {
    const { lists } = simulate();
    const multi = lists.find((x) => x.keys.includes('9:practice'));
    expect(multi?.keys).toEqual(['8:practice', '9:practice', '10:study', '10:practice']); // 9+2+14+5 = 30
  });

  it('אף יום לא עובר את התקרה, וקצב של בערך פרק ביום (22 פרקים ב־23 ימי לימוד)', () => {
    const { lists } = simulate();
    expect(Math.max(...lists.map((x) => x.weight))).toBeLessThanOrEqual(30);
    expect(lists).toHaveLength(23);
    const mean = lists.reduce((s, x) => s + x.weight, 0) / lists.length;
    expect(mean).toBeGreaterThan(20);
    expect(mean).toBeLessThan(25);
  });

  it('פרקים מתפצלים רק כשהם גדולים מהתקרה: 1, 2, 4, 7, 8, 19. כל השאר ביום אחד', () => {
    const { lists } = simulate();
    const dayOf = (key: string) => lists.find((x) => x.keys.includes(key))?.d;
    const split = CHAPTERS.map((c) => c.id).filter((id) => {
      const s = dayOf(`${id}:study`);
      const p = dayOf(`${id}:practice`);
      return s !== undefined && p !== undefined && s !== p;
    });
    expect(split).toEqual([1, 2, 4, 7, 8, 19]);
  });

  it('פרק קטן לא נשבר באמצע: שארית שלא נכנסת נדחית כפרק שלם ליום הבא', () => {
    const from11 = real.filter((p) => p.chapterId >= 11);
    // פרק 11 (15) נכנס כולו. פרק 12 (21) לא נכנס בשארית (15+21 > 30), ולכן נדחה כולו ולא מתפצל
    expect(packDay(from11, 30).map((p) => p.key)).toEqual(['11:study', '11:practice']);
    expect(packDay(from11.filter((p) => p.chapterId >= 12), 30).map((p) => p.key)).toEqual(['12:study', '12:practice']);
  });

  it('פרק גדול מהתקרה מתפצל, ובשארית היום ממשיכים לפרק הבא (תרגול 18 + מבוא לשטח 9)', () => {
    const from4practice = real.filter((p) => p.chapterId > 4 || p.key === '4:practice');
    expect(packDay(from4practice, 30).map((p) => p.key)).toEqual(['4:practice', '5:study']);
  });

  it('מי שעוברת על הרשימה מסיימת ב־3.1, ויש לה עתודה עד 19.1', () => {
    expect(simulate().finish).toBe('2027-01-03');
  });

  it('מד המצב מול הלוז: מי שעוברת על הרשימה היא תמיד "בקצב" (פער פחות מחצי יום)', () => {
    expect(Math.max(...simulate().lags.map(Math.abs))).toBeLessThan(0.5);
  });

  it('מפספסת כמה ימים אבל עדיין תסיים עד 10.1 ← "בקצב", והרשימה ממשיכה מאיפה שהיא עצרה', () => {
    const plan = computeToday({ today: '2026-12-11', parts: real, done: { '1:study': '2026-12-08' }, dates });
    expect(plan.targetParts.map((p) => p.key)).toEqual(['1:practice']);
    expect(plan.pace?.kind).toBe('on');
  });

  it('"מאחור" רק אחרי שנגמר המרווח (6 ימי לימוד), וסופר רק את מה שמעבר לו', () => {
    // 8.12 נעשה, ואז הפסקה. 17.12: עברו 8 ימי לימוד, 7 בלי עבודה ← יום אחד מעבר למרווח
    const at = (today: string) => computeToday({ today, parts: real, done: { '1:study': '2026-12-08' }, dates }).pace;
    expect(at('2026-12-16')?.kind).toBe('on');
    expect(at('2026-12-17')).toMatchObject({ kind: 'behind', days: 1 });
    expect(at('2026-12-18')).toMatchObject({ kind: 'behind', days: 2 });
  });

  it('הודעת "בקצב"/"מאחור" תואמת לתחזית מול 10.1 (עד יום אחד של עיגול)', () => {
    for (let d = dates.start; d <= '2027-01-10'; d = addDays(d, 1)) {
      for (let m = 0; m < real.length; m++) {
        const done: DoneMap = Object.fromEntries(real.slice(0, m).map((p) => [p.key, addDays(d, -1)]));
        const plan = computeToday({ today: d, parts: real, done, dates });
        const behind = plan.pace?.kind === 'behind' || plan.pace?.kind === 'far-behind';
        if (behind) expect(plan.projectedEnd! > '2027-01-10', `${d} ${m}`).toBe(true);
        else expect(plan.projectedEnd! <= '2027-01-11', `${d} ${m}`).toBe(true);
      }
    }
  });

  it('לפני הלוז: מי שעשתה יותר מהיום האידיאלי נחשבת "לפני"', () => {
    const done: DoneMap = { '1:study': '2026-12-08', '1:practice': '2026-12-08', '2:study': '2026-12-08' }; // 65 עמ׳ ביום הראשון
    const p = computePace('2026-12-09', real, done, dates);
    expect(p.kind).toBe('ahead');
  });

  it('הגנה על המועד: אם היא מתאחרת מאוד, התקרה עולה כדי לסיים עד 19.1', () => {
    const plan = computeToday({ today: '2027-01-10', parts: real, done: {}, dates });
    expect(plan.remainingStudyDays).toBe(9);
    expect(plan.targetWeight).toBeCloseTo(503 / 9, 6); // 55.9 ולא 30
    expect(plan.targetParts.length).toBeGreaterThan(computeToday({ today: '2026-12-08', parts: real, done: {}, dates }).targetParts.length);
  });

  it('תחזית סיום: 3.1 בלוז המלא, מאוחר יותר אם פספסה, ו-null אם סיימה או אין נתונים', () => {
    expect(computeToday({ today: '2026-12-08', parts: real, done: {}, dates }).projectedEnd).toBe('2027-01-03');
    const late = computeToday({ today: '2026-12-15', parts: real, done: {}, dates }).projectedEnd as string;
    expect(late > '2027-01-03').toBe(true);
    expect(late <= '2027-01-19').toBe(true);
    const all = Object.fromEntries(real.map((p) => [p.key, '2026-12-30']));
    expect(computeToday({ today: '2027-01-05', parts: real, done: all, dates }).projectedEnd).toBeNull();
    const equal = buildParts(CHAPTERS.map((c) => ({ ...c, pages: null, practicePages: null })));
    expect(computeToday({ today: '2026-12-08', parts: equal, done: {}, dates }).projectedEnd).toBeNull();
  });

  it('סיום מוקדם: מצב "study" עם allDone (בלי רשימה), והמסך מציג רשימת חזרה', () => {
    const all = Object.fromEntries(real.map((p) => [p.key, '2027-01-03']));
    const plan = computeToday({ today: '2027-01-05', parts: real, done: all, dates });
    expect(plan.mode).toBe('study');
    expect(plan.allDone).toBe(true);
    expect(plan.targetParts).toEqual([]);
  });
});
