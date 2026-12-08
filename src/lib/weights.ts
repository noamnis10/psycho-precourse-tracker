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
  PRACTICE_COEF: number;
}

export const partKey = (chapterId: number, kind: PartKind): string => `${chapterId}:${kind}`;

const positive = (n: number | null): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * בונה את החלקים לפי הסדר: פרק 1 לימוד, פרק 1 תרגול, פרק 2 לימוד...
 *
 * משקל:
 *  - אם אף פרק לא מולא (pages/practicePages ריקים): כל חלק שווה 1.
 *  - אחרת: לימוד = pages × PAGE_COEF, תרגול = practicePages × PRACTICE_COEF.
 *  - `pages: 0` = אין לימוד בפרק, ו־`practicePages: 0` = אין תרגול בפרק. **חלק כזה לא קיים כלל** (22 פרקים, אבל פחות מ־44 חלקים).
 *  - חלק שחסר לו נתון (null) מקבל את ממוצע החלקים מאותו סוג שכן מולאו
 *    (ואם אין כאלה, ממוצע כל החלקים שמולאו), כדי שפרק ריק לא ייחשב כמשקל אפס.
 */
export function buildParts(
  chapters: ChapterConfig[] = CHAPTERS,
  coefs: WeightCoefs = WEIGHTS,
): Part[] {
  const raw = chapters.map((c) => ({
    chapter: c,
    study: positive(c.pages) ? c.pages * coefs.PAGE_COEF : null,
    hasStudy: c.pages !== 0,
    hasPractice: c.practicePages !== 0,
    practice: positive(c.practicePages) ? c.practicePages * coefs.PRACTICE_COEF : null,
  }));

  const knownStudy = raw.flatMap((r) => (r.study !== null ? [r.study] : []));
  const knownPractice = raw.flatMap((r) => (r.practice !== null ? [r.practice] : []));
  const allKnown = [...knownStudy, ...knownPractice];

  const fallback = (known: number[]): number =>
    allKnown.length === 0 ? 1 : known.length > 0 ? avg(known) : avg(allKnown);

  const parts: Part[] = [];
  for (const r of raw) {
    if (r.hasStudy) {
      parts.push({
        key: partKey(r.chapter.id, 'study'),
        chapterId: r.chapter.id,
        kind: 'study',
        weight: r.study ?? fallback(knownStudy),
      });
    }
    if (r.hasPractice) {
      parts.push({
        key: partKey(r.chapter.id, 'practice'),
        chapterId: r.chapter.id,
        kind: 'practice',
        weight: r.practice ?? fallback(knownPractice),
      });
    }
  }
  return parts;
}

export const totalWeight = (parts: Part[]): number => parts.reduce((s, p) => s + p.weight, 0);
