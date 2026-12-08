import { TIME_ZONE } from '../config/plan';

/** מפתח תאריך: YYYY-MM-DD */
export type DateKey = string;

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** "היום" לפי שעון ירושלים, בלי קשר לאזור הזמן של המכשיר */
export function todayKey(now: Date = new Date()): DateKey {
  return dayFormatter.format(now);
}

function toUTC(key: DateKey): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = new Date(toUTC(key) + n * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/** b - a בימים שלמים */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

/** יום בשבוע של תאריך לוח שנה: 0=ראשון ... 6=שבת */
export function weekday(key: DateKey): number {
  return new Date(toUTC(key)).getUTCDay();
}

export function isSaturday(key: DateKey): boolean {
  return weekday(key) === 6;
}

/** מספר ימי לימוד (בלי שבתות) בטווח סגור [from, to]. 0 אם הטווח ריק. */
export function studyDaysBetween(from: DateKey, to: DateKey): number {
  const total = diffDays(from, to) + 1;
  if (total <= 0) return 0;
  let count = 0;
  for (let i = 0; i < total; i++) {
    if (!isSaturday(addDays(from, i))) count++;
  }
  return count;
}

const HE_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

/** "יום שלישי, 8.12" */
export function formatDayHe(key: DateKey): string {
  const [, m, d] = key.split('-').map(Number);
  return `יום ${HE_DAYS[weekday(key)]}, ${d}.${m}`;
}

/** "8.12" */
export function formatShortHe(key: DateKey): string {
  const [, m, d] = key.split('-').map(Number);
  return `${d}.${m}`;
}

/** "8.12.2026" */
export function formatDateHe(key: DateKey): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${d}.${m}.${y}`;
}
