import { DAY_CAPACITY, DATES, FAR_BEHIND_DAYS, PACE_TARGET } from '../config/plan';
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
  /** יעד היום במשקל: עם נתוני עמודים התקרה היומית, בלעדיהם הממוצע שנשאר ליום */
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
  /** מתי היא תסיים את הכמותי אם תעבוד בקצב היומי (עם נתוני עמודים בלבד). null אם סיימה או אין נתונים */
  projectedEnd: DateKey | null;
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

const sumWeight = (xs: Part[]): number => xs.reduce((a, p) => a + p.weight, 0);

/** האם משקלי החלקים שונים זה מזה (כלומר מולאו נתוני עמודים) */
export function hasVariedWeights(parts: Part[]): boolean {
  return parts.some((p) => Math.abs(p.weight - parts[0].weight) > EPS);
}

/**
 * ממלא יום לפי הסדר, ביחידות של פרק:
 *  - פרק שהחלקים שנשארו בו נכנסים בתקרה נלקח **כולו** (מבוא ותרגול ביחד), או נדחה כולו ליום הבא אם אין לו מקום.
 *    כך פרקים קצרים משתלבים (כמה פרקים ביום), ואף פרק קטן לא נשבר באמצע.
 *  - פרק שגדול מהתקרה מתפצל לפי חלקים (מבוא היום, תרגול מחר), ובשארית היום אפשר להמשיך לפרק הבא.
 *  - תמיד לפחות חלק אחד, גם אם הוא לבדו מעל התקרה.
 */
export function packDay(todo: Part[], capacity: number): Part[] {
  const out: Part[] = [];
  let cum = 0;
  const started = new Set<number>();
  let i = 0;
  while (i < todo.length) {
    const p = todo[i];
    const chapterParts = todo.filter((q) => q.chapterId === p.chapterId);
    const chapterWeight = sumWeight(chapterParts);
    if (!started.has(p.chapterId) && chapterWeight <= capacity + EPS) {
      if (out.length > 0 && cum + chapterWeight > capacity + EPS) break; // כל הפרק נדחה
      out.push(...chapterParts);
      cum += chapterWeight;
      started.add(p.chapterId);
      i += chapterParts.length;
      continue;
    }
    if (out.length > 0 && cum + p.weight > capacity + EPS) break; // חלק של פרק גדול שלא נכנס
    out.push(p);
    cum += p.weight;
    started.add(p.chapterId);
    i++;
  }
  return out;
}

/** תקרת היום: DAY_CAPACITY, ולא פחות ממה שנדרש כדי לסיים עד המועד (הגנה על 19.1 כשהיא מתאחרת מאוד) */
const capacityFor = (remainingWeight: number, remainingDays: number, capacity: number): number =>
  Math.max(capacity, remainingWeight / Math.max(1, remainingDays));

/** המשקל של כל יום בלוז האידיאלי: מתחילים ב־8.12 ועוברים על כל החלקים בלי לפספס יום */
export function idealDays(parts: Part[], dates: PlanDates = DATES, capacity: number = DAY_CAPACITY): number[] {
  const n = studyDaysBetween(dates.start, dates.mathEnd);
  const days: number[] = [];
  let todo = parts;
  while (todo.length > 0 && days.length < parts.length) {
    const list = packDay(todo, capacityFor(sumWeight(todo), n - days.length, capacity));
    days.push(sumWeight(list));
    todo = todo.slice(list.length);
  }
  return days;
}

/** המקום במסלול האידיאלי, בימים (שבר = חלק מיום), לפי משקל שהושלם */
function idealPosition(weight: number, days: number[]): number {
  let cum = 0;
  for (let k = 0; k < days.length; k++) {
    if (weight < cum + days[k] - EPS) return k + (weight - cum) / days[k];
    cum += days[k];
  }
  return days.length;
}

/** מתי היא תסיים אם תמלא כל יום לימוד את התקרה, החל מהיום (שבתות מדולגות) */
function projectEnd(from: DateKey, todo: Part[], dates: PlanDates, capacity: number): DateKey | null {
  let rest = todo;
  let day = from;
  for (let guard = 0; rest.length > 0 && guard < 400; guard++) {
    while (isSaturday(day)) day = addDays(day, 1);
    const cap = capacityFor(sumWeight(rest), studyDaysBetween(day, dates.mathEnd), capacity);
    rest = rest.slice(packDay(rest, cap).length);
    if (rest.length === 0) return day;
    day = addDays(day, 1);
  }
  return null;
}

/** מד מצב: הפער בימים מול התוכנית. עם נתוני עמודים: הלוז האידיאלי של "פרק ביום" (idealDays). בלעדיהם: תוכנית ליניארית מתחילת התוכנית ועד סיום המתמטיקה (בלי שבתות). */
export function computePace(
  today: DateKey,
  parts: Part[],
  done: DoneMap,
  dates: PlanDates = DATES,
): PaceStatus {
  const total = totalWeight(parts);
  const actualBefore = parts.filter((p) => doneBefore(done, p, today)).reduce((s, p) => s + p.weight, 0);
  const doneToday = parts.filter((p) => done[p.key] === today).reduce((s, p) => s + p.weight, 0);
  const studyDaysBefore = studyDaysBetween(dates.start, addDays(today, -1));

  let lag: number;
  if (hasVariedWeights(parts)) {
    // מול הלוז האידיאלי: כמה ימים של הלוז הושלמו בפועל לעומת כמה ימי לימוד עברו.
    // שיעור היום עצמו לא נחשב פיגור עד שהוא נעשה: מה שהושלם היום מקטין פער רק מעבר ליום האידיאלי של היום.
    const days = idealDays(parts, dates);
    // מרווח: ימי הלימוד שבין סוף הלוז המושלם (3.1) לבין היעד (PACE_TARGET). פיגור נספר רק אחרי שהמרווח נגמר.
    const slack = Math.max(0, studyDaysBetween(dates.start, PACE_TARGET) - days.length);
    const k = Math.min(studyDaysBefore, days.length + slack);
    const quotaToday = isSaturday(today) ? 0 : (days[k] ?? 0);
    const rawLag = k - idealPosition(actualBefore + Math.max(0, doneToday - quotaToday), days);
    lag = rawLag > 0 ? Math.max(0, rawLag - slack) : rawLag;
  } else {
    // בלי נתוני עמודים: תוכנית ליניארית מתחילת התוכנית ועד סיום הכמותי (בלי שבתות)
    const studyDaysTotal = studyDaysBetween(dates.start, dates.mathEnd);
    const w = total / studyDaysTotal; // משקל יומי לפי התוכנית הליניארית
    const expectedBefore = Math.min(total, w * studyDaysBefore);
    const quotaToday = isSaturday(today) ? 0 : w; // שיעור היום עצמו לא נחשב פיגור עד שהוא נעשה
    lag = (expectedBefore - actualBefore - Math.max(0, doneToday - quotaToday)) / w;
  }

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

export interface TodayInput {
  today: DateKey;
  parts: Part[];
  done: DoneMap;
  /** כמה חלקים נוספים ביקשה היום ב"רוצה להמשיך?" */
  extra?: number;
  dates?: PlanDates;
}

/**
 * הרשימה של היום. הכלל תלוי בנתונים:
 *  - עם נתוני עמודים: "פרק ביום". ממלאים את היום לפי הסדר עד תקרה (DAY_CAPACITY, ברירת מחדל 30 עמודים),
 *    כך שפרק גדול מתפצל (מבוא היום, תרגול מחר) ופרקים קצרים משתלבים. התקרה עולה מעצמה רק אם צריך כדי לסיים עד 19.1.
 *  - בלי נתונים (כל החלקים שווים): יעד = remainingWeight / remainingStudyDays, והרשימה עד שמגיעים ליעד (עיגול למעלה).
 * remainingWeight נמדד בתחילת היום (בלי מה שהושלם היום), כך שהרשימה לא "בורחת" בכל סימון.
 * מחושב מחדש בכל יום, ולכן יום שפוספס פשוט מזיז את הלוז (ומתפזר רק אם המועד בסכנה).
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
    projectedEnd: null,
  };

  if (mode === 'review' || mode === 'course') return base;

  const remainingStudyDays = Math.max(1, studyDaysBetween(today, dates.mathEnd));
  const unfinishedAtStart = parts.filter((p) => !doneBefore(done, p, today));
  const remainingAtStart = unfinishedAtStart.reduce((s, p) => s + p.weight, 0);
  const dataMode = hasVariedWeights(parts);
  const spread = remainingAtStart / remainingStudyDays;
  const targetWeight = saturday ? 0 : dataMode ? capacityFor(remainingAtStart, remainingStudyDays, DAY_CAPACITY) : spread;

  let targetParts: Part[] = [];
  if (!saturday && dataMode) {
    targetParts = packDay(unfinishedAtStart, targetWeight);
  } else if (!saturday) {
    let cum = 0; // בלי נתונים: עיגול כלפי מעלה, "עד שמגיעים ליעד"
    for (const p of unfinishedAtStart) {
      if (targetParts.length > 0 && cum >= targetWeight - EPS) break;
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
    projectedEnd: dataMode && unfinishedAtStart.length > 0 ? projectEnd(today, unfinishedAtStart, dates, DAY_CAPACITY) : null,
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
  const s = study ? done[study.key] !== undefined : null; // null = אין חלק מבוא בפרק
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
