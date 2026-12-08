import { DATES } from '../config/plan';
import { addDays, diffDays, isSaturday, studyDaysBetween, type DateKey } from './dates';
import type { PlanDates } from './pace';

/** study = יום לימוד · rest = שבת · review = יום חזרה · course = יום תחילת הקורס */
export type TrackKind = 'study' | 'rest' | 'review' | 'course';
/** active = היה בו משהו שסומן · idle = עבר בלי סימון (נייטרלי, לא "כישלון") */
export type TrackState = 'active' | 'idle' | 'today' | 'future';

export interface TrackCell {
  date: DateKey;
  kind: TrackKind;
  state: TrackState;
}

export interface ActivityInput {
  words: Record<DateKey, boolean[]>;
  texts: Record<DateKey, boolean>;
  done: Record<string, DateKey>;
  reviewed: Record<string, DateKey>;
}

/** ימים שבהם סומן משהו: סבב מילים, טקסט, חלק מתמטיקה, או "חזרתי" */
export function activeDays(a: ActivityInput): Set<DateKey> {
  const days = new Set<DateKey>();
  for (const [day, rounds] of Object.entries(a.words)) if (rounds.some(Boolean)) days.add(day);
  for (const [day, on] of Object.entries(a.texts)) if (on) days.add(day);
  for (const day of Object.values(a.done)) days.add(day);
  for (const day of Object.values(a.reviewed)) days.add(day);
  return days;
}

/** כל הימים מתחילת התוכנית ועד יום הקורס: 37 לימוד + 7 שבתות + 3 חזרה + יום הקורס */
export function buildTrack(today: DateKey, activity: ActivityInput, dates: PlanDates = DATES): TrackCell[] {
  const active = activeDays(activity);
  const length = diffDays(dates.start, dates.courseStart) + 1;
  return Array.from({ length }, (_, i) => {
    const date = addDays(dates.start, i);
    const kind: TrackKind =
      date >= dates.courseStart ? 'course' : isSaturday(date) ? 'rest' : date > dates.mathEnd ? 'review' : 'study';
    const state: TrackState =
      date === today ? 'today' : date > today ? 'future' : active.has(date) ? 'active' : 'idle';
    return { date, kind, state };
  });
}

/** מקום (אינדקס) של תאריך במסלול, או -1 אם מחוץ אליו */
export function trackIndex(date: DateKey, dates: PlanDates = DATES): number {
  const i = diffDays(dates.start, date);
  return i >= 0 && i <= diffDays(dates.start, dates.courseStart) ? i : -1;
}

/** "יום לימוד N מתוך 37", או null מחוץ לימי הלימוד ובשבת */
export function studyDayNumber(today: DateKey, dates: PlanDates = DATES): { n: number; of: number } | null {
  if (today < dates.start || today > dates.mathEnd || isSaturday(today)) return null;
  return { n: studyDaysBetween(dates.start, today), of: studyDaysBetween(dates.start, dates.mathEnd) };
}
