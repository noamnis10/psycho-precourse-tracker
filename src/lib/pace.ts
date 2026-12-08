import { DATES, FAR_BEHIND_DAYS } from '../config/plan';
import { addDays, diffDays, isSaturday, studyDaysBetween, type DateKey } from './dates';
import { totalWeight, type Part } from './weights';

/** מפתח חלק → התאריך שבו סומן כהושלם */
export type DoneMap = Record<string, DateKey>;

export interface PlanDates {
  start: DateKey;
  mathEnd: DateKey;
  bufferStart: DateKey;
  bufferEnd: DateKey;
  courseStart: DateKey;
}

export type Mode = 'before' | 'study' | 'review' | 'course';

export interface PaceStatus {
  /** on = בקצב, ahead = לפני, behind = מאחור, far-behind = מאחור מעבר לסף ההודעה המרגיעה */
  kind: 'on' | 'ahead' | 'behind' | 'far-behind';
  /** מספר ימים שלם (0 כש-on) */
  days: number;
  /** הפער הגולמי בימים: חיובי = מאחור, שלילי = לפני */
  lagDays: number;
}

export interface TodayPlan {
  mode: Mode;
  saturday: boolean;
  /** כל חלקי המתמטיקה סומנו */
  allDone: boolean;
  daysToCourse: number;
  /** ימי לימוד שנשארו כולל היום (אם היום לא שבת) */
  remainingStudyDays: number;
  /** משקל שנשאר כרגע */
  remainingWeight: number;
  /** משקל שנשאר בתחילת היום (קבוע לאורך היום) */
  remainingAtStart: number;
  /** יעד היום במשקל */
  targetWeight: number;
  /** החלקים של יעד היום */
  targetParts: Part[];
  /** חלקים שנוספו ב"רוצה להמשיך?" */
  extraParts: Part[];
  /** targetParts + extraParts */
  listParts: Part[];
  /** כל חלקי הרשימה סומנו, ויש עוד חלקים אחריה, לכן אפשר להציע "רוצה להמשיך?" */
  canContinue: boolean;
  /** יעד היום הושג (כל חלקי היעד סומנו) */
  targetComplete: boolean;
  /** מד מצב. null מחוץ לימי הלימוד */
  pace: PaceStatus | null;
}

const EPS = 1e-9;

export function modeOf(today: DateKey, dates: PlanDates = DATES): Mode {
  if (today < dates.start) return 'before';
  if (today <= dates.mathEnd) return 'study';
  if (today <= dates.bufferEnd) return 'review';
  return 'course';
}

const isDone = (done: DoneMap, p: Part): boolean => done[p.key] !== undefined;
const doneBefore = (done: DoneMap, p: Part, today: DateKey): boolean =>
  done[p.key] !== undefined && done[p.key] < today;

export function remainingWeight(parts: Part[], done: DoneMap): number {
  return parts.filter((p) => !isDone(done, p)).reduce((s, p) => s + p.weight, 0);
}

export function completedWeight(parts: Part[], done: DoneMap): number {
  return totalWeight(parts) - remainingWeight(parts, done);
}

/** מד מצב: הפער בימים מול תוכנית ליניארית מתחילת התוכנית ועד סיום המתמטיקה (בלי שבתות). */
export function computePace(
  today: DateKey,
  parts: Part[],
  done: DoneMap,
  dates: PlanDates = DATES,
): PaceStatus {
  const total = totalWeight(parts);
  const studyDaysTotal = studyDaysBetween(dates.start, dates.mathEnd);
  const w = total / studyDaysTotal; // משקל יומי לפי התוכנית הליניארית

  const studyDaysBefore = studyDaysBetween(dates.start, addDays(today, -1));
  const expectedBefore = Math.min(total, w * studyDaysBefore);
  const actualBefore = parts.filter((p) => doneBefore(done, p, today)).reduce((s, p) => s + p.weight, 0);
  const doneToday = parts.filter((p) => done[p.key] === today).reduce((s, p) => s + p.weight, 0);

  // שיעור היום עצמו לא נחשב פיגור עד שהוא נעשה: מה שהושלם היום מקטין פער רק מעבר לשיעור היומי.
  const quotaToday = isSaturday(today) ? 0 : w;
  const lag = (expectedBefore - actualBefore - Math.max(0, doneToday - quotaToday)) / w;

  const rounded = Math.round(Math.abs(lag));
  if (rounded === 0) return { kind: 'on', days: 0, lagDays: lag };
  if (lag < 0) return { kind: 'ahead', days: rounded, lagDays: lag };
  if (lag > FAR_BEHIND_DAYS) return { kind: 'far-behind', days: rounded, lagDays: lag };
  return { kind: 'behind', days: rounded, lagDays: lag };
}

/**
 * הפער בימים בתחילת היום, בלי מה שסומן היום (חיובי = מאחור).
 * שימושי למשהו שצריך להישאר קבוע לאורך היום, כמו בחירת העידוד.
 */
export function lagAtStartOfDay(today: DateKey, parts: Part[], done: DoneMap, dates: PlanDates = DATES): number {
  const before: DoneMap = Object.fromEntries(Object.entries(done).filter(([, day]) => day < today));
  return computePace(today, parts, before, dates).lagDays;
}

/** האם משקלי החלקים שונים זה מזה (כלומר מולאו נתוני עמודים) */
export function hasVariedWeights(parts: Part[]): boolean {
  return parts.some((p) => Math.abs(p.weight - parts[0].weight) > EPS);
}

export interface TodayInput {
  today: DateKey;
  parts: Part[];
  done: DoneMap;
  /** כמה חלקים נוספים ביקשה היום ב"רוצה להמשיך?" */
  extra?: number;
  dates?: PlanDates;
}

/**
 * יעד היום = remainingWeight / remainingStudyDays, כאשר remainingWeight נמדד בתחילת היום
 * (בלי מה שהושלם היום), כך שהיעד לא "בורח" בכל סימון. מחושב מחדש בכל יום,
 * ולכן יום שפוספס מתפזר אוטומטית על הימים שנשארו.
 * הרשימה היא החלקים הבאים לפי הסדר עד שהמשקל המצטבר מגיע ליעד (לפחות חלק אחד).
 * העיגול: עם משקלים שונים לגבול הקרוב ביותר, ועם משקלים שווים כלפי מעלה.
 */
export function computeToday(input: TodayInput): TodayPlan {
  const dates = input.dates ?? DATES;
  const { parts, done } = input;
  const extra = Math.max(0, input.extra ?? 0);
  const mode = modeOf(input.today, dates);
  // לפני תחילת התוכנית מציגים תצוגה מקדימה של היום הראשון
  const today = mode === 'before' ? dates.start : input.today;
  const saturday = isSaturday(today);

  const allDone = parts.every((p) => isDone(done, p));
  const daysToCourse = Math.max(0, diffDays(input.today, dates.courseStart));
  const remaining = remainingWeight(parts, done);

  const base: TodayPlan = {
    mode,
    saturday,
    allDone,
    daysToCourse,
    remainingStudyDays: 0,
    remainingWeight: remaining,
    remainingAtStart: remaining,
    targetWeight: 0,
    targetParts: [],
    extraParts: [],
    listParts: [],
    canContinue: false,
    targetComplete: false,
    pace: null,
  };

  if (mode === 'review' || mode === 'course') return base;

  const remainingStudyDays = Math.max(1, studyDaysBetween(today, dates.mathEnd));
  const unfinishedAtStart = parts.filter((p) => !doneBefore(done, p, today));
  const remainingAtStart = unfinishedAtStart.reduce((s, p) => s + p.weight, 0);
  const targetWeight = saturday ? 0 : remainingAtStart / remainingStudyDays;

  const targetParts: Part[] = [];
  if (!saturday) {
    // עם משקלים שונים (יש נתוני עמודים): חלק נכנס לרשימה אם יותר ממחציתו נכנסת ביעד (עיגול לגבול הקרוב).
    // עם משקלים שווים (אין נתונים): עיגול כלפי מעלה, "עד שמגיעים ליעד". ראו docs/PACE-ENGINE.md
    const nearest = hasVariedWeights(parts);
    let cum = 0;
    for (const p of unfinishedAtStart) {
      if (targetParts.length > 0) {
        const stop = nearest ? cum + p.weight / 2 > targetWeight + EPS : cum >= targetWeight - EPS;
        if (stop) break;
      }
      targetParts.push(p);
      cum += p.weight;
    }
  }

  const rest = unfinishedAtStart.slice(targetParts.length);
  const extraParts = saturday ? [] : rest.slice(0, extra);
  const listParts = [...targetParts, ...extraParts];

  const targetComplete = targetParts.length > 0 && targetParts.every((p) => isDone(done, p));
  const listComplete = listParts.length > 0 && listParts.every((p) => isDone(done, p));
  const canContinue = !saturday && listComplete && rest.length > extraParts.length;

  return {
    ...base,
    remainingStudyDays,
    remainingAtStart,
    targetWeight,
    targetParts,
    extraParts,
    listParts,
    canContinue,
    targetComplete,
    pace: computePace(today, parts, done, dates),
  };
}

// ───────────── מצב פרקים (מסך התקדמות וחזרה) ─────────────

export type ChapterStatus = 'none' | 'study' | 'practice' | 'done';

/**
 * מצב פרק לפי החלקים שלו. פרק עם חלק אחד בלבד (בלי תרגול, או תרגול בלבד) נחשב "הושלם" כשהחלק הזה סומן.
 */
export function chapterStatus(chapterParts: Part[], done: DoneMap): ChapterStatus {
  const study = chapterParts.find((p) => p.kind === 'study');
  const practice = chapterParts.find((p) => p.kind === 'practice');
  const s = study ? done[study.key] !== undefined : null; // null = אין חלק לימוד בפרק
  const p = practice ? done[practice.key] !== undefined : null;
  if (s === null) return p ? 'done' : 'none';
  if (p === null) return s ? 'done' : 'none';
  if (s && p) return 'done';
  if (s) return 'study';
  if (p) return 'practice';
  return 'none';
}

/** מצב חזרה: פרקים לא גמורים קודם (לפי הסדר), אחריהם הגמורים */
export function reviewOrder(parts: Part[], done: DoneMap): { chapterId: number; status: ChapterStatus }[] {
  const ids = [...new Set(parts.map((p) => p.chapterId))];
  const items = ids.map((chapterId) => ({
    chapterId,
    status: chapterStatus(
      parts.filter((p) => p.chapterId === chapterId),
      done,
    ),
  }));
  return [...items.filter((i) => i.status !== 'done'), ...items.filter((i) => i.status === 'done')];
}

/** אחוז התקדמות לפי משקל, 0..1 */
export function progressFraction(parts: Part[], done: DoneMap): number {
  const total = totalWeight(parts);
  return total === 0 ? 0 : completedWeight(parts, done) / total;
}
