import { describe, expect, it } from 'vitest';
import { SPLASH_MIN_MS, splashWait } from './splash';

describe('מסך טעינה: זמן המתנה', () => {
  it('נטען מהר ← ממתינים עד המינימום', () => {
    expect(splashWait(300)).toBe(SPLASH_MIN_MS - 300);
    expect(splashWait(0)).toBe(SPLASH_MIN_MS);
  });
  it('נטען לאט ← לא מוסיפים שום המתנה', () => {
    expect(splashWait(SPLASH_MIN_MS)).toBe(0);
    expect(splashWait(5000)).toBe(0);
  });
  it('דפדפן אוטומטי (בדיקות) ← בלי המתנה', () => {
    expect(splashWait(10, true)).toBe(0);
  });
});
