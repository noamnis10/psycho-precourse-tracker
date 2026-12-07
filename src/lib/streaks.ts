import { WORDS_ROUNDS_PER_DAY } from '../config/plan';
import { addDays, type DateKey } from './dates';

/** תאריך → מצב ארבעת סבבי המילים */
export type WordsMap = Record<DateKey, boolean[]>;
/** תאריך → האם נקרא טקסט */
export type TextsMap = Record<DateKey, boolean>;

export const emptyRounds = (): boolean[] => Array.from({ length: WORDS_ROUNDS_PER_DAY }, () => false);

export const roundsDone = (rounds: boolean[] | undefined): number => (rounds ? rounds.filter(Boolean).length : 0);

/**
 * רצף: ימים ברציפות עם לפחות סבב מילים אחד.
 * אם היום עוד בלי סבב, הרצף נספר עד אתמול (היום עוד לא נגמר, לכן הרצף לא "נשבר").
 */
export function wordsStreak(words: WordsMap, today: DateKey): number {
  let day = roundsDone(words[today]) >= 1 ? today : addDays(today, -1);
  let streak = 0;
  while (roundsDone(words[day]) >= 1) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/** ימים מלאים: כל ארבעת הסבבים */
export function fullDays(words: WordsMap): number {
  return Object.values(words).filter((r) => roundsDone(r) >= WORDS_ROUNDS_PER_DAY).length;
}

export function textsRead(texts: TextsMap): number {
  return Object.values(texts).filter(Boolean).length;
}
