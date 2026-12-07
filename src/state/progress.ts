import { WORDS_ROUNDS_PER_DAY } from '../config/plan';
import type { DateKey } from '../lib/dates';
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

/** מנרמל מסמך שהגיע מהשרת או מהאחסון המקומי */
export function normalizeState(raw: unknown): ProgressState {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ProgressState>;
  return {
    v: 1,
    done: r.done && typeof r.done === 'object' ? r.done : {},
    words: r.words && typeof r.words === 'object' ? r.words : {},
    texts: r.texts && typeof r.texts === 'object' ? r.texts : {},
    extra: r.extra && typeof r.extra === 'object' ? r.extra : {},
    reviewed: r.reviewed && typeof r.reviewed === 'object' ? r.reviewed : {},
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : base.updatedAt,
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
