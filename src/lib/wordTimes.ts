import { REMINDER_TIMES, WORDS_ROUNDS_PER_DAY } from '../config/plan';

/** שעות ברירת המחדל של סבבי המילים (מקובץ ההגדרות). היא יכולה לשנות אותן באפליקציה. */
export const DEFAULT_WORD_TIMES: readonly string[] = REMINDER_TIMES.words;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isTime = (v: unknown): v is string => typeof v === 'string' && TIME_RE.test(v);

/** 4 שעות תקינות (HH:MM) ממוינות, או undefined אם הקלט לא תקין. משמש לקריאת נתונים שמורים. */
export function normalizeWordTimes(v: unknown): string[] | undefined {
  if (!Array.isArray(v) || v.length !== WORDS_ROUNDS_PER_DAY || !v.every(isTime)) return undefined;
  return [...v].sort();
}

export type WordTimesCheck = { ok: true; times: string[] } | { ok: false; error: string };

/** בדיקת שעות שהוזנו במסך העריכה. מחזיר שעות ממוינות (סבב 1 הוא המוקדם ביותר) או הודעת שגיאה. */
export function validateWordTimes(input: string[]): WordTimesCheck {
  if (input.length !== WORDS_ROUNDS_PER_DAY || !input.every(isTime)) {
    return { ok: false, error: 'בכל סבב צריך לבחור שעה.' };
  }
  const sorted = [...input].sort();
  if (new Set(sorted).size !== sorted.length) {
    return { ok: false, error: 'יש שתי שעות זהות. לכל סבב שעה אחרת.' };
  }
  return { ok: true, times: sorted };
}

/** השעות לתצוגה: מה ששמרה, ואם לא שינתה, ברירת המחדל */
export function resolveWordTimes(stored?: string[]): string[] {
  return stored ? [...stored] : [...DEFAULT_WORD_TIMES];
}
