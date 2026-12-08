import { BEHIND_POOL_FROM_DAYS, ENCOURAGEMENTS, type EncouragementPool } from '../config/encouragements';
import { DATES } from '../config/plan';
import { diffDays, type DateKey } from './dates';
import type { Mode, PlanDates } from './pace';

export interface EncouragementInput {
  today: DateKey;
  mode: Mode;
  saturday: boolean;
  /** כל חלקי המתמטיקה סומנו */
  allDone: boolean;
  /** הפער בימים בתחילת היום (חיובי = מאחור). ראו lagAtStartOfDay */
  lagAtStart: number;
}

/** איזה מאגר מתאים ליום: שבת, חזרה, פיגור, או יום רגיל */
export function choosePool(i: EncouragementInput): EncouragementPool {
  if (i.mode === 'before') return 'before';
  if (i.mode === 'course') return 'course';
  if (i.saturday) return 'saturday';
  if (i.mode === 'review' || i.allDone) return 'review';
  return i.lagAtStart >= BEHIND_POOL_FROM_DAYS ? 'behind' : 'study';
}

/**
 * העידוד של היום. הבחירה דטרמיניסטית לפי התאריך: אותה הודעה לאורך כל היום, והודעה אחרת בכל יום.
 * (הפער נמדד בתחילת היום, כך שהודעה לא מתחלפת באמצע היום כשהיא מסמנת חלקים.)
 */
export function pickEncouragement(
  i: EncouragementInput,
  pools: Record<EncouragementPool, string[]> = ENCOURAGEMENTS,
  dates: PlanDates = DATES,
): { pool: EncouragementPool; text: string } {
  let pool = choosePool(i);
  if (pools[pool].length === 0) pool = 'study';
  const list = pools[pool];
  const offset = diffDays(dates.start, i.today);
  return { pool, text: list[((offset % list.length) + list.length) % list.length] };
}
