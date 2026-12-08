import { describe, expect, it } from 'vitest';
import { addDays, studyDaysBetween } from './dates';
import {
  chapterStatus,
  computePace,
  computeToday,
  modeOf,
  reviewOrder,
  type DoneMap,
  type PlanDates,
} from './pace';
import { buildParts, type Part } from './weights';
import { CHAPTERS } from '../config/plan';

const dates: PlanDates = {
  start: '2026-12-08',
  mathEnd: '2027-01-19',
  bufferStart: '2027-01-20',
  bufferEnd: '2027-01-23',
  courseStart: '2027-01-24',
};

// משקלים שווים: 44 חלקים של 1
const parts: Part[] = buildParts(CHAPTERS.map((c) => ({ ...c, pages: null, practicePages: null })));
const total = parts.length; // 44
const N = studyDaysBetween(dates.start, dates.mathEnd); // 37
const w = total / N;

const doneUpTo = (count: number, on: string): DoneMap =>
  Object.fromEntries(parts.slice(0, count).map((p) => [p.key, on]));

describe('נתוני בסיס', () => {
  it('37 ימי לימוד בלי שבתות ו-44 חלקים', () => {
    expect(N).toBe(37);
    expect(total).toBe(44);
  });

  it('מצבי תקופה', () => {
    expect(modeOf('2026-12-07', dates)).toBe('before');
    expect(modeOf('2026-12-08', dates)).toBe('study');
    expect(modeOf('2027-01-19', dates)).toBe('study');
    expect(modeOf('2027-01-20', dates)).toBe('review');
    expect(modeOf('2027-01-23', dates)).toBe('review');
    expect(modeOf('2027-01-24', dates)).toBe('course');
  });
});

describe('יום רגיל', () => {
  it('היום הראשון: יעד 44/37, הרשימה מגיעה ליעד ומתחילה בפרק 1', () => {
    const plan = computeToday({ today: '2026-12-08', parts, done: {}, dates });
    expect(plan.mode).toBe('study');
    expect(plan.remainingStudyDays).toBe(37);
    expect(plan.targetWeight).toBeCloseTo(w, 6);
    // 1.19 → שני חלקים (המצטבר 1 עדיין מתחת ליעד)
    expect(plan.targetParts.map((p) => p.key)).toEqual(['1:study', '1:practice']);
    expect(plan.pace?.kind).toBe('on');
    expect(plan.targetComplete).toBe(false);
  });

  it('היעד קבוע לאורך היום גם אחרי שסימנה חלקים', () => {
    const before = computeToday({ today: '2026-12-08', parts, done: {}, dates });
    const after = computeToday({ today: '2026-12-08', parts, done: doneUpTo(2, '2026-12-08'), dates });
    expect(after.targetWeight).toBeCloseTo(before.targetWeight, 9);
    expect(after.targetParts.map((p) => p.key)).toEqual(before.targetParts.map((p) => p.key));
    expect(after.targetComplete).toBe(true);
    expect(after.pace?.kind).not.toBe('behind');
  });

  it('לפני ההתחלה: תצוגה מקדימה של היום הראשון וספירה לאחור', () => {
    const plan = computeToday({ today: '2026-12-07', parts, done: {}, dates });
    expect(plan.mode).toBe('before');
    expect(plan.targetParts[0].key).toBe('1:study');
    expect(plan.daysToCourse).toBe(48);
  });
});

describe('פספוס כמה ימים', () => {
  it('היעד גדל והפיגור מתפזר, והמד מראה פיגור', () => {
    // שישי 11.12: ימי הלימוד שעברו בלי שום עבודה הם 8, 9, 10 = 3
    const today = '2026-12-11';
    const plan = computeToday({ today, parts, done: {}, dates });
    expect(plan.remainingStudyDays).toBe(N - 3);
    expect(plan.targetWeight).toBeCloseTo(total / (N - 3), 6);
    expect(plan.targetWeight).toBeGreaterThan(w);
    expect(plan.pace?.kind).toBe('behind');
    expect(plan.pace?.days).toBe(3);
  });

  it('אחרי שבת הפיגור לא גדל: שבת לא נספרת (ראשון 13.12 = 4 ימי לימוד שעברו)', () => {
    const sunday = computePace('2026-12-13', parts, {}, dates);
    expect(Math.round(sunday.lagDays)).toBe(4);
    const friday = computePace('2026-12-11', parts, {}, dates);
    expect(Math.round(friday.lagDays)).toBe(3);
  });

  it('פיגור של יותר מ-3 ימים מסומן far-behind (הודעה מרגיעה)', () => {
    const pace = computePace('2026-12-20', parts, {}, dates); // 9 ימי לימוד לפניו
    expect(pace.kind).toBe('far-behind');
  });

  it('עבודה היום שמעבר לשיעור הליניארי מקטינה את הפיגור', () => {
    const today = '2026-12-14';
    const lagBefore = computePace(today, parts, {}, dates).lagDays;
    const lagAfter = computePace(today, parts, doneUpTo(6, today), dates).lagDays;
    expect(lagAfter).toBeLessThan(lagBefore);
  });
});

describe('שבת', () => {
  it('בשבת אין יעד מתמטיקה, ושבת לא נספרת כיום לימוד', () => {
    const plan = computeToday({ today: '2026-12-12', parts, done: {}, dates });
    expect(plan.saturday).toBe(true);
    expect(plan.targetParts).toEqual([]);
    expect(plan.targetWeight).toBe(0);
    expect(plan.canContinue).toBe(false);
    // 8,9,10,11 עברו, 12 שבת. נשארו 37-4 = 33 ימי לימוד
    expect(plan.remainingStudyDays).toBe(33);
  });

  it('שבת לא יוצרת פיגור: המד ביום ראשון אחרי שבת זהה למד ביום שישי', () => {
    // עבודה מושלמת בימי א-ו. הדגימה: סיום כל יעד קבוע
    const perfectDone: DoneMap = {};
    for (let i = 0, d = '2026-12-08'; d < '2026-12-13'; d = addDays(d, 1)) {
      if (d === '2026-12-12') continue;
      const take = parts.slice(i, i + 2);
      take.forEach((p) => (perfectDone[p.key] = d));
      i += 2;
    }
    const sunday = computePace('2026-12-13', parts, perfectDone, dates);
    expect(['on', 'ahead']).toContain(sunday.kind);
  });
});

describe('עבודה מעבר ליעד', () => {
  it('אחרי שהושלם היעד אפשר להמשיך, ו"רוצה להמשיך?" מוסיף את החלק הבא', () => {
    const done = doneUpTo(2, '2026-12-08');
    const p0 = computeToday({ today: '2026-12-08', parts, done, dates });
    expect(p0.canContinue).toBe(true);

    const p1 = computeToday({ today: '2026-12-08', parts, done, extra: 1, dates });
    expect(p1.extraParts.map((p) => p.key)).toEqual(['2:study']);
    expect(p1.listParts).toHaveLength(3);
    // החלק החדש עוד לא סומן, ולכן אין הצעה נוספת
    expect(p1.canContinue).toBe(false);

    const p2 = computeToday({
      today: '2026-12-08',
      parts,
      done: { ...done, '2:study': '2026-12-08' },
      extra: 1,
      dates,
    });
    expect(p2.canContinue).toBe(true);
  });

  it('מי שעובדת מעל היעד נהיית "לפני הקצב" והיעד של מחר קטן', () => {
    // ביום הראשון סימנה 8 חלקים
    const done = doneUpTo(8, '2026-12-08');
    const tomorrow = computeToday({ today: '2026-12-09', parts, done, dates });
    expect(tomorrow.pace?.kind).toBe('ahead');
    expect(tomorrow.targetWeight).toBeLessThan(w);
  });
});

describe('ימי באפר', () => {
  it('20.1-23.1: מצב חזרה, בלי יעד, ופרקים לא גמורים ראשונים', () => {
    const done: DoneMap = {};
    for (const id of [1, 2, 3]) {
      done[`${id}:study`] = '2027-01-10';
      done[`${id}:practice`] = '2027-01-10';
    }
    done['4:study'] = '2027-01-11';
    const plan = computeToday({ today: '2027-01-21', parts, done, dates });
    expect(plan.mode).toBe('review');
    expect(plan.listParts).toEqual([]);
    expect(plan.pace).toBeNull();
    expect(plan.daysToCourse).toBe(3);

    const order = reviewOrder(parts, done);
    // 4 (חלקי) ראשון, 1-3 הגמורים בסוף
    expect(order[0]).toEqual({ chapterId: 4, status: 'study' });
    expect(order.slice(-3).map((o) => o.chapterId)).toEqual([1, 2, 3]);
    expect(order.slice(-3).every((o) => o.status === 'done')).toBe(true);
  });

  it('אחרי תחילת הקורס מצב course', () => {
    const plan = computeToday({ today: '2027-01-24', parts, done: {}, dates });
    expect(plan.mode).toBe('course');
    expect(plan.daysToCourse).toBe(0);
  });
});

describe('סיום מוקדם', () => {
  it('אם הכול סומן: allDone, אין יעד, ואין פיגור', () => {
    const done = doneUpTo(total, '2026-12-30');
    const plan = computeToday({ today: '2027-01-05', parts, done, dates });
    expect(plan.allDone).toBe(true);
    expect(plan.targetParts).toEqual([]);
    expect(plan.remainingWeight).toBe(0);
    expect(plan.pace?.kind).toBe('ahead');
    expect(plan.canContinue).toBe(false);
  });
});

describe('משקלים לפי נתוני עמודים', () => {
  it('נתונים ריקים: כל החלקים שווים', () => {
    expect(new Set(parts.map((p) => p.weight))).toEqual(new Set([1]));
  });

  it('נתונים מלאים: המשקל יחסי, והמקדמים משנים את החלוקה', () => {
    const chapters = CHAPTERS.map((c, i) => ({ ...c, pages: 10 + i, practicePages: 20 }));
    const a = buildParts(chapters, { PAGE_COEF: 1, PRACTICE_COEF: 1 });
    const b = buildParts(chapters, { PAGE_COEF: 1, PRACTICE_COEF: 0.5 });
    expect(a[0].weight).toBe(10);
    expect(a[1].weight).toBe(20);
    expect(b[1].weight).toBe(10);
  });

  it('פרק שלא מולא מקבל את ממוצע החלקים מאותו סוג, ולא אפס', () => {
    const chapters = CHAPTERS.map((c, i) => (i < 2 ? { ...c, pages: 10, practicePages: 30 } : { ...c, pages: null, practicePages: null }));
    const ps = buildParts(chapters, { PAGE_COEF: 1, PRACTICE_COEF: 1 });
    expect(ps[4].weight).toBe(10); // לימוד של פרק 3
    expect(ps[5].weight).toBe(30); // תרגול של פרק 3
  });
});

describe('מצב פרק', () => {
  const ch = (id: number) => parts.filter((p) => p.chapterId === id);
  it('לא התחיל / לימוד / תרגול / הושלם', () => {
    expect(chapterStatus(ch(1), {})).toBe('none');
    expect(chapterStatus(ch(1), { '1:study': 'x' })).toBe('study');
    expect(chapterStatus(ch(1), { '1:practice': 'x' })).toBe('practice');
    expect(chapterStatus(ch(1), { '1:study': 'x', '1:practice': 'x' })).toBe('done');
  });
});

describe('פרק בלי תרגול (practicePages: 0)', () => {
  const chapters = CHAPTERS.map((c) => ({ ...c, pages: 10, practicePages: c.id === 5 ? 0 : 5 }));
  const ps = buildParts(chapters, { PAGE_COEF: 1, PRACTICE_COEF: 1 });
  const ch5 = ps.filter((p) => p.chapterId === 5);

  it('אין לו חלק תרגול: 21 פרקים עם שני חלקים ואחד עם חלק אחד (43 חלקים)', () => {
    expect(ps).toHaveLength(43);
    expect(ch5.map((p) => p.kind)).toEqual(['study']);
    expect(ps.some((p) => p.key === '5:practice')).toBe(false);
  });

  it('הוא נחשב "הושלם" כשהלימוד סומן', () => {
    expect(chapterStatus(ch5, {})).toBe('none');
    expect(chapterStatus(ch5, { '5:study': '2026-12-10' })).toBe('done');
  });

  it('לא מושפע ממשקל התרגול הממוצע של שאר הפרקים, וסדר החזרה מתחשב בו', () => {
    const done = { '5:study': '2027-01-10' };
    const order = reviewOrder(ps, done);
    expect(order.at(-1)).toEqual({ chapterId: 5, status: 'done' });
    expect(order[0].chapterId).toBe(1);
  });

  it('אפשר לסיים הכול גם בלי חלק תרגול לפרק (allDone)', () => {
    const done = Object.fromEntries(ps.map((p) => [p.key, '2026-12-30']));
    const plan = computeToday({ today: '2027-01-05', parts: ps, done, dates });
    expect(plan.allDone).toBe(true);
  });
});
