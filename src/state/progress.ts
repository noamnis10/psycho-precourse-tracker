import { WORDS_ROUNDS_PER_DAY } from '../config/plan';
import type { DateKey } from '../lib/dates';
import { normalizeWordTimes } from '../lib/wordTimes';
import type { DoneMap } from '../lib/pace';
import { emptyRounds, type TextsMap, type WordsMap } from '../lib/streaks';

/** כל מצב ההתקדמות. מסמך JSON אחד, נשמר גם ב-localStorage וגם ב-Supabase. */
export interface ProgressState {
  v: 1;
  /** מפתח חלק → תאריך השלמה */
  done: DoneMap;
  words: WordsMap;
  texts: TextsMap;
  /** כמה חלקים נוספים ביקשה בכל יום ב"רוצה להמשיך?" */
  extra: Record<DateKey, number>;
  /** ימי חזרה: מספר פרק → תאריך שבו סומן "חזרתי" */
  reviewed: Record<string, DateKey>;
  /** שעות סבבי המילים שהיא בחרה (4, ממוינות). חסר = ברירת המחדל מקובץ ההגדרות */
  wordTimes?: string[];
  updatedAt: string;
}

export const emptyState = (): ProgressState => ({
  v: 1,
  done: {},
  words: {},
  texts: {},
  extra: {},
  reviewed: {},
  updatedAt: new Date(0).toISOString(),
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (v: unknown): v is string => typeof v === 'string' && DATE_RE.test(v);
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** משאיר רק ערכים תקינים מתוך אובייקט (ערך פגום נזרק, ולא מפיל את האפליקציה) */
function pick<T>(raw: unknown, keyOk: (k: string) => boolean, map: (v: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isRecord(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const mapped = keyOk(k) ? map(v) : undefined;
    if (mapped !== undefined) out[k] = mapped;
  }
  return out;
}

/**
 * מנרמל מסמך שהגיע מהשרת או מהאחסון המקומי. כל שדה נבדק, כך שנתונים ישנים, חסרים או פגומים
 * לא מפילים את האפליקציה (חלק מהערכים נזרקים, והשאר נשמרים).
 */
export function normalizeState(raw: unknown): ProgressState {
  const base = emptyState();
  if (!isRecord(raw)) return base;
  return {
    v: 1,
    done: pick(raw.done, (k) => k.length < 20, (v) => (isDate(v) ? v : undefined)),
    words: pick(raw.words, isDate, (v) =>
      Array.isArray(v) ? Array.from({ length: WORDS_ROUNDS_PER_DAY }, (_, i) => v[i] === true) : undefined,
    ),
    texts: pick(raw.texts, isDate, (v) => (v === true ? true : undefined)),
    extra: pick(raw.extra, isDate, (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1000 ? v : undefined)),
    reviewed: pick(raw.reviewed, (k) => /^\d{1,2}$/.test(k), (v) => (isDate(v) ? v : undefined)),
    wordTimes: normalizeWordTimes(raw.wordTimes),
    updatedAt: typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt)) ? raw.updatedAt : base.updatedAt,
  };
}

const touch = (s: ProgressState): ProgressState => ({ ...s, updatedAt: new Date().toISOString() });

export function toggleRound(s: ProgressState, day: DateKey, index: number): ProgressState {
  const current = s.words[day] ?? emptyRounds();
  const next = Array.from({ length: WORDS_ROUNDS_PER_DAY }, (_, i) => (i === index ? !current[i] : Boolean(current[i])));
  return touch({ ...s, words: { ...s.words, [day]: next } });
}

export function togglePart(s: ProgressState, key: string, day: DateKey): ProgressState {
  const done = { ...s.done };
  if (done[key] !== undefined) delete done[key];
  else done[key] = day;
  return touch({ ...s, done });
}

export function toggleText(s: ProgressState, day: DateKey): ProgressState {
  const texts = { ...s.texts };
  if (texts[day]) delete texts[day];
  else texts[day] = true;
  return touch({ ...s, texts });
}

export function addExtra(s: ProgressState, day: DateKey): ProgressState {
  return touch({ ...s, extra: { ...s.extra, [day]: (s.extra[day] ?? 0) + 1 } });
}

export function toggleReviewed(s: ProgressState, chapterId: number, day: DateKey): ProgressState {
  const reviewed = { ...s.reviewed };
  const k = String(chapterId);
  if (reviewed[k] !== undefined) delete reviewed[k];
  else reviewed[k] = day;
  return touch({ ...s, reviewed });
}

/** שינוי שעות סבבי המילים. null = חזרה לברירת המחדל. מצפה לשעות שכבר עברו validateWordTimes. */
export function setWordTimes(s: ProgressState, times: string[] | null): ProgressState {
  const next = { ...s, wordTimes: times ? normalizeWordTimes(times) : undefined };
  return touch(next);
}
