import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './plan';
import { PARTS } from '../lib/model';

/** בדיקות מבנה לנתונים האמיתיים (לא נועלות את המספרים עצמם, כדי שאפשר יהיה לעדכן אותם) */
describe('נתוני הפרקים האמיתיים', () => {
  it('22 פרקים, מספור 1–22 בסדר, כל פרק עם שם', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual(Array.from({ length: 22 }, (_, i) => i + 1));
    expect(CHAPTERS.every((c) => c.title.trim().length > 0)).toBe(true);
    expect(CHAPTERS[0].title).toBe('משוואות ואי־שוויונים');
    expect(CHAPTERS[21].title).toBe('חיובי שלילי');
  });

  it('עמודי לימוד ועמודי תרגול: מספר שלם, 0 = אין חלק כזה, ובכל פרק יש לפחות חלק אחד', () => {
    for (const c of CHAPTERS) {
      expect(Number.isInteger(c.pages) && (c.pages as number) >= 0, `לימוד ${c.id}`).toBe(true);
      expect(Number.isInteger(c.practicePages) && (c.practicePages as number) >= 0, `תרגול ${c.id}`).toBe(true);
      expect((c.pages as number) + (c.practicePages as number), `פרק ${c.id} בלי שום חלק`).toBeGreaterThan(0);
    }
  });

  it('כל חלק קיים בדיוק כשיש לו עמודים, ומשקלו שווה לעמודים שלו', () => {
    const expected = CHAPTERS.reduce((n, c) => n + ((c.pages ?? 0) > 0 ? 1 : 0) + ((c.practicePages ?? 0) > 0 ? 1 : 0), 0);
    expect(PARTS).toHaveLength(expected);
    for (const c of CHAPTERS) {
      for (const [kind, pages] of [['study', c.pages], ['practice', c.practicePages]] as const) {
        const part = PARTS.find((p) => p.key === `${c.id}:${kind}`);
        if ((pages ?? 0) > 0) expect(part?.weight, `${kind} ${c.id}`).toBe(pages);
        else expect(part, `אין ${kind} ${c.id}`).toBeUndefined();
      }
    }
  });

  it('החלקים לפי הסדר: פרק 1 לימוד, פרק 1 תרגול, פרק 2 לימוד...', () => {
    const order = PARTS.map((p) => p.chapterId);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(PARTS[0].key).toBe('1:study');
    expect(PARTS[1].key).toBe('1:practice');
    // פרק שהוא תרגול בלבד: מופיע רק עם תרגול
    expect(PARTS.filter((p) => p.chapterId === 9).map((p) => p.kind)).toEqual(['practice']);
  });
});
