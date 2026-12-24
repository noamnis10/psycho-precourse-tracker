import { describe, expect, it } from 'vitest';
import { BEHIND_POOL_FROM_DAYS, ENCOURAGEMENTS } from '../config/encouragements';
import { addDays } from './dates';
import { choosePool, pickEncouragement, type EncouragementInput } from './encouragement';
import { computeToday, lagAtStartOfDay, type PlanDates } from './pace';
import { PARTS } from './model';

const dates: PlanDates = {
  start: '2026-12-08',
  mathEnd: '2027-01-19',
  bufferStart: '2027-01-20',
  bufferEnd: '2027-01-23',
  courseStart: '2027-01-24',
};

const base: EncouragementInput = { today: '2026-12-10', mode: 'study', saturday: false, allDone: false, lagAtStart: 0 };

describe('בחירת מאגר', () => {
  it('יום רגיל ← study', () => expect(choosePool(base)).toBe('study'));
  it('שבת ← saturday', () => expect(choosePool({ ...base, saturday: true })).toBe('saturday'));
  it('שבת עוקפת גם פיגור', () => expect(choosePool({ ...base, saturday: true, lagAtStart: 5 })).toBe('saturday'));
  it('פיגור מהסף ומעלה ← behind, ומתחת לסף ← study', () => {
    expect(choosePool({ ...base, lagAtStart: BEHIND_POOL_FROM_DAYS })).toBe('behind');
    expect(choosePool({ ...base, lagAtStart: BEHIND_POOL_FROM_DAYS - 0.1 })).toBe('study');
    expect(choosePool({ ...base, lagAtStart: -2 })).toBe('study'); // לפני הקצב
  });
  it('ימי חזרה וסיום מוקדם ← review', () => {
    expect(choosePool({ ...base, mode: 'review' })).toBe('review');
    expect(choosePool({ ...base, allDone: true })).toBe('review');
  });
  it('לפני ההתחלה ← before, ומהקורס ← course', () => {
    expect(choosePool({ ...base, mode: 'before' })).toBe('before');
    expect(choosePool({ ...base, mode: 'course' })).toBe('course');
  });
});

describe('עידוד יומי', () => {
  it('אותה הודעה לאורך כל היום, והפער נמדד בתחילת היום (סימון באמצע היום לא מחליף אותה)', () => {
    const today = '2026-12-14';
    const before = lagAtStartOfDay(today, PARTS, {}, dates);
    const during = lagAtStartOfDay(today, PARTS, Object.fromEntries(PARTS.slice(0, 6).map((p) => [p.key, today])), dates);
    expect(during).toBeCloseTo(before, 9);
    const a = pickEncouragement({ ...base, today, lagAtStart: before }, ENCOURAGEMENTS, dates);
    const b = pickEncouragement({ ...base, today, lagAtStart: during }, ENCOURAGEMENTS, dates);
    expect(a).toEqual(b);
  });

  it('אף הודעה לא חוזרת מ-8.12 ועד 23.1 בימי לימוד רגילים', () => {
    const seen = new Set<string>();
    for (let d = '2026-12-08'; d <= '2027-01-23'; d = addDays(d, 1)) {
      const { text } = pickEncouragement({ ...base, today: d }, ENCOURAGEMENTS, dates);
      expect(seen.has(text)).toBe(false);
      seen.add(text);
    }
  });

  it('ימים רצופים מקבלים הודעות שונות בכל מאגר', () => {
    for (const mode of ['study', 'review'] as const) {
      const a = pickEncouragement({ ...base, mode, today: '2026-12-10' }, ENCOURAGEMENTS, dates).text;
      const b = pickEncouragement({ ...base, mode, today: '2026-12-11' }, ENCOURAGEMENTS, dates).text;
      expect(a).not.toBe(b);
    }
  });

  it('מאגר ריק נופל חזרה ל-study', () => {
    const pools = { ...ENCOURAGEMENTS, saturday: [] };
    expect(pickEncouragement({ ...base, saturday: true }, pools, dates).pool).toBe('study');
  });

  it('לפני ההתחלה (תאריך לפני start) לא קורס', () => {
    expect(pickEncouragement({ ...base, mode: 'before', today: '2026-12-07' }, ENCOURAGEMENTS, dates).text).toBeTruthy();
  });
});

describe('איכות המאגר', () => {
  it('במאגר study לפחות 48 הודעות, כדי שאף אחת לא תחזור לפני הקורס', () => {
    expect(ENCOURAGEMENTS.study.length).toBeGreaterThanOrEqual(48);
  });
  it('לכל מאגר יש הודעות', () => {
    for (const [pool, list] of Object.entries(ENCOURAGEMENTS)) expect(list.length, pool).toBeGreaterThan(0);
  });
  it('אין כפילויות, שורות ריקות, שורות ארוכות או תבניות שלא מולאו', () => {
    const all = Object.values(ENCOURAGEMENTS).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const m of all) {
      expect(m.trim()).toBe(m);
      expect(m.length).toBeGreaterThan(10);
      expect(m.length).toBeLessThanOrEqual(130);
      expect(m).not.toMatch(/[{}]|undefined|null/);
    }
  });
  it('כל כינויי החיבה מופיעים במאגר', () => {
    const text = Object.values(ENCOURAGEMENTS).flat().join('\n');
    for (const name of ['יפיופה', 'יפה שלי', 'אהבה שלי', 'מושלמת שלי', 'מעייני שלי', 'מעייני', 'כוסית אחולבלועה', 'כוסית', 'יא תותחית']) {
      expect(text, name).toContain(name);
    }
  });
});

describe('lagAtStartOfDay מול computeToday', () => {
  it('הפער בתחילת היום שווה למד המצב: בתוך המרווח 0, ואחריו פיגור', () => {
    for (const today of ['2026-12-11', '2026-12-18', '2026-12-24']) {
      const lag = lagAtStartOfDay(today, PARTS, {}, dates);
      expect(computeToday({ today, parts: PARTS, done: {}, dates }).pace?.days).toBe(Math.round(lag));
    }
    expect(lagAtStartOfDay('2026-12-11', PARTS, {}, dates)).toBe(0);
    expect(lagAtStartOfDay('2026-12-24', PARTS, {}, dates)).toBeGreaterThan(3);
  });
});
