import { CHAPTERS } from '../config/plan';
import { buildParts } from './weights';

/** 44 החלקים, נבנים פעם אחת מקובץ ההגדרות */
export const PARTS = buildParts();
export const CHAPTER_IDS = CHAPTERS.map((c) => c.id);
export const PART_BY_KEY = new Map(PARTS.map((p) => [p.key, p]));
