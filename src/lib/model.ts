import { CHAPTERS } from '../config/plan';
import type { Part } from './weights';
import { buildParts } from './weights';

/** החלקים, נבנים פעם אחת מקובץ ההגדרות (פרק בלי תרגול מקבל חלק לימוד בלבד) */
export const PARTS = buildParts();
export const CHAPTER_IDS = CHAPTERS.map((c) => c.id);
export const PART_BY_KEY = new Map(PARTS.map((p) => [p.key, p]));

/** החלקים של פרק אחד (לימוד, ואם יש גם תרגול) */
export const partsOfChapter = (chapterId: number): Part[] => PARTS.filter((p) => p.chapterId === chapterId);
export const hasPractice = (chapterId: number): boolean => partsOfChapter(chapterId).some((p) => p.kind === 'practice');
export const hasStudy = (chapterId: number): boolean => partsOfChapter(chapterId).some((p) => p.kind === 'study');
