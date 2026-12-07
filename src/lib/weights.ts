import { CHAPTERS, WEIGHTS, type ChapterConfig } from '../config/plan';

export type PartKind = 'study' | 'practice';

export interface Part {
  /** מפתח יציב, למשל "8:study" */
  key: string;
  chapterId: number;
  kind: PartKind;
  weight: number;
}

export interface WeightCoefs {
  PAGE_COEF: number;
  QUESTION_COEF: number;
}

export const partKey = (chapterId: number, kind: PartKind): string => `${chapterId}:${kind}`;

const positive = (n: number | null): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * בונה את 44 החלקים לפי הסדר: פרק 1 לימוד, פרק 1 תרגול, פרק 2 לימוד...
 *
 * משקל:
 *  - אם אף פרק לא מולא (pages/questions ריקים): כל חלק שווה 1.
 *  - אחרת: לימוד = pages × PAGE_COEF, תרגול = questions × QUESTION_COEF.
 *  - חלק שחסר לו נתון מקבל את ממוצע החלקים מאותו סוג שכן מולאו
 *    (ואם אין כאלה, ממוצע כל החלקים שמולאו), כדי שפרק ריק לא ייחשב כמשקל אפס.
 */
export function buildParts(
  chapters: ChapterConfig[] = CHAPTERS,
  coefs: WeightCoefs = WEIGHTS,
): Part[] {
  const raw = chapters.map((c) => ({
    chapter: c,
    study: positive(c.pages) ? c.pages * coefs.PAGE_COEF : null,
    practice: positive(c.questions) ? c.questions * coefs.QUESTION_COEF : null,
  }));

  const knownStudy = raw.flatMap((r) => (r.study !== null ? [r.study] : []));
  const knownPractice = raw.flatMap((r) => (r.practice !== null ? [r.practice] : []));
  const allKnown = [...knownStudy, ...knownPractice];

  const parts: Part[] = [];
  for (const r of raw) {
    const fallback = (known: number[]): number =>
      allKnown.length === 0 ? 1 : known.length > 0 ? avg(known) : avg(allKnown);
    parts.push({
      key: partKey(r.chapter.id, 'study'),
      chapterId: r.chapter.id,
      kind: 'study',
      weight: r.study ?? fallback(knownStudy),
    });
    parts.push({
      key: partKey(r.chapter.id, 'practice'),
      chapterId: r.chapter.id,
      kind: 'practice',
      weight: r.practice ?? fallback(knownPractice),
    });
  }
  return parts;
}

export const totalWeight = (parts: Part[]): number => parts.reduce((s, p) => s + p.weight, 0);
