import { describe, expect, it } from 'vitest';
import {
  NOTE_MAX,
  archivedNotes,
  currentNote,
  deleteArchivedNote,
  emptyNotes,
  normalizeNotes,
  promptFor,
  setCurrentNote,
  setNoteMode,
} from './notes';

describe('הפתק שלי: מצב קבוע (ברירת מחדל)', () => {
  it('ברירת המחדל היא קבוע, והפתק זהה בכל יום', () => {
    const n = setCurrentNote(emptyNotes(), '2026-12-08', 'אני מסוגלת');
    expect(n.mode).toBe('pinned');
    expect(currentNote(n, '2026-12-08')).toBe('אני מסוגלת');
    expect(currentNote(n, '2026-12-20')).toBe('אני מסוגלת');
  });
  it('רווחים בלבד או טקסט ריק מוחקים את הפתק', () => {
    const n = setCurrentNote(emptyNotes(), '2026-12-08', 'שלום');
    expect(currentNote(setCurrentNote(n, '2026-12-08', '   '), '2026-12-08')).toBe('');
    expect(currentNote(setCurrentNote(n, '2026-12-08', ''), '2026-12-08')).toBe('');
  });
  it(`נחתך ל-${NOTE_MAX} תווים`, () => {
    expect(currentNote(setCurrentNote(emptyNotes(), '2026-12-08', 'א'.repeat(1000)), '2026-12-08')).toHaveLength(NOTE_MAX);
  });
});

describe('הפתק שלי: נקי כל יום + ארכיון', () => {
  const daily = (n = emptyNotes()) => setNoteMode(n, 'daily');
  it('כל יום מתחיל ריק, והקודם עובר לארכיון', () => {
    let n = daily();
    n = setCurrentNote(n, '2026-12-08', 'יום ראשון');
    expect(currentNote(n, '2026-12-08')).toBe('יום ראשון');
    expect(currentNote(n, '2026-12-09')).toBe('');
    expect(archivedNotes(n, '2026-12-09')).toEqual([{ date: '2026-12-08', text: 'יום ראשון' }]);
  });
  it('פתק היום לא נחשב ארכיון, והארכיון מסודר מהחדש לישן בלי ריקים', () => {
    let n = daily();
    n = setCurrentNote(n, '2026-12-08', 'א');
    n = setCurrentNote(n, '2026-12-10', 'ג');
    n = setCurrentNote(n, '2026-12-09', 'ב');
    expect(archivedNotes(n, '2026-12-10').map((x) => x.date)).toEqual(['2026-12-09', '2026-12-08']);
  });
  it('מעבר בין מצבים לא מוחק כלום', () => {
    let n = setCurrentNote(emptyNotes(), '2026-12-08', 'קבוע');
    n = setNoteMode(n, 'daily');
    expect(currentNote(n, '2026-12-09')).toBe('');
    n = setCurrentNote(n, '2026-12-09', 'יומי');
    n = setNoteMode(n, 'pinned');
    expect(currentNote(n, '2026-12-09')).toBe('קבוע');
    expect(n.byDate['2026-12-09']).toBe('יומי');
  });
  it('מחיקה מהארכיון מוחקת רק את הפתק ההוא', () => {
    let n = daily();
    n = setCurrentNote(setCurrentNote(n, '2026-12-08', 'א'), '2026-12-09', 'ב');
    n = deleteArchivedNote(n, '2026-12-08');
    expect(n.byDate).toEqual({ '2026-12-09': 'ב' });
  });
});

describe('normalizeNotes: נתונים פגומים לא מפילים', () => {
  it('קלט לא תקין ← פתק ריק במצב קבוע', () => {
    for (const bad of [null, undefined, 5, 'x', [], true]) expect(normalizeNotes(bad)).toEqual(emptyNotes());
  });
  it('שדות פגומים נזרקים והתקינים נשמרים', () => {
    const n = normalizeNotes({ mode: 'weird', pinned: 7, byDate: { '2026-12-08': 'שלום', bad: 'x', '2026-12-09': 5, '2026-12-10': '  ' } });
    expect(n.mode).toBe('pinned');
    expect(n.pinned).toBe('');
    expect(n.byDate).toEqual({ '2026-12-08': 'שלום' });
  });
  it('מצב תקין עובר כמו שהוא', () => {
    const good = { v: 1 as const, mode: 'daily' as const, pinned: 'א', byDate: { '2026-12-08': 'ב' } };
    expect(normalizeNotes(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });
});

describe('שורת עידוד לכתיבה', () => {
  it('דטרמיניסטית לפי היום, וקיימת בכל יום', () => {
    expect(promptFor('2026-12-08')).toBe(promptFor('2026-12-08'));
    for (let d = 8; d < 30; d++) expect(promptFor(`2026-12-${String(d).padStart(2, '0')}`).length).toBeGreaterThan(5);
  });
});
