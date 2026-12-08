import { CHAPTERS } from '../config/plan';
import type { ChapterStatus } from './pace';

export const chapterTitle = (id: number): string => CHAPTERS.find((c) => c.id === id)?.title ?? `פרק ${id}`;

export const partLabel = (kind: 'study' | 'practice'): string => (kind === 'study' ? 'לימוד' : 'תרגול');

/** "יום אחד" / "יומיים" / "3 ימים" */
export function daysHe(n: number): string {
  if (n === 1) return 'יום אחד';
  if (n === 2) return 'יומיים';
  return `${n} ימים`;
}

export const statusLabel: Record<ChapterStatus, string> = {
  none: 'לא התחיל',
  study: 'לימוד ✓',
  practice: 'תרגול ✓',
  done: 'הושלם',
};

/** גודל החלק לתצוגה, אם מולא בקובץ ההגדרות */
export function partSize(chapterId: number, kind: 'study' | 'practice'): string | null {
  const c = CHAPTERS.find((x) => x.id === chapterId);
  if (!c) return null;
  if (kind === 'study' && c.pages) return `${c.pages} עמ׳`;
  if (kind === 'practice' && c.practicePages) return `${c.practicePages} עמ׳`;
  return null;
}
