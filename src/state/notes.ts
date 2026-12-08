import { useCallback, useRef, useState } from 'react';
import type { DateKey } from '../lib/dates';

/**
 * "הפתק שלי": פתק אישי שהיא כותבת לעצמה.
 * **פרטי לגמרי:** נשמר רק ב-localStorage של המכשיר, במפתח נפרד (`psy:notes`).
 * הוא לא חלק ממצב ההתקדמות, ולכן אף פעם לא נשלח ל-Supabase, לא מסונכרן ולא מגובה. אין ייצוא.
 */
export type NoteMode = 'pinned' | 'daily';

export interface NotesState {
  v: 1;
  /** pinned = פתק אחד קבוע שמופיע כל יום (ברירת מחדל) · daily = לוח נקי כל יום, והקודמים בארכיון */
  mode: NoteMode;
  pinned: string;
  byDate: Record<DateKey, string>;
}

export const NOTES_KEY = 'psy:notes';
export const NOTE_MAX = 300;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const clip = (s: unknown): string => (typeof s === 'string' ? s.slice(0, NOTE_MAX) : '');

export const emptyNotes = (): NotesState => ({ v: 1, mode: 'pinned', pinned: '', byDate: {} });

/** מנרמל מסמך שנטען מהאחסון: ערך פגום נזרק ולא מפיל את האפליקציה */
export function normalizeNotes(raw: unknown): NotesState {
  const base = emptyNotes();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return base;
  const r = raw as Record<string, unknown>;
  const byDate: Record<DateKey, string> = {};
  if (typeof r.byDate === 'object' && r.byDate !== null && !Array.isArray(r.byDate)) {
    for (const [d, t] of Object.entries(r.byDate)) if (DATE_RE.test(d) && clip(t).trim() !== '') byDate[d] = clip(t);
  }
  return { v: 1, mode: r.mode === 'daily' ? 'daily' : 'pinned', pinned: clip(r.pinned), byDate };
}

/** הפתק שמוצג היום: הקבוע, או זה של היום (ריק בבוקר חדש) */
export const currentNote = (n: NotesState, today: DateKey): string => (n.mode === 'pinned' ? n.pinned : (n.byDate[today] ?? ''));

/** שמירת הפתק הנוכחי. טקסט ריק (או רווחים בלבד) מוחק אותו. */
export function setCurrentNote(n: NotesState, today: DateKey, text: string): NotesState {
  const t = clip(text);
  if (n.mode === 'pinned') return { ...n, pinned: t.trim() === '' ? '' : t };
  const byDate = { ...n.byDate };
  if (t.trim() === '') delete byDate[today];
  else byDate[today] = t;
  return { ...n, byDate };
}

/** מעבר בין מצבים. שום טקסט לא נמחק: הקבוע נשמר, והיומיים נשארים בארכיון. */
export const setNoteMode = (n: NotesState, mode: NoteMode): NotesState => ({ ...n, mode });

/** הארכיון: פתקים של ימים קודמים (לא של היום), החדש ראשון */
export function archivedNotes(n: NotesState, today: DateKey): { date: DateKey; text: string }[] {
  return Object.entries(n.byDate)
    .filter(([d, t]) => d < today && t.trim() !== '')
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, text]) => ({ date, text }));
}

export function deleteArchivedNote(n: NotesState, date: DateKey): NotesState {
  const byDate = { ...n.byDate };
  delete byDate[date];
  return { ...n, byDate };
}

const PROMPTS = [
  'על מה אני גאה היום?',
  'מה אני רוצה להגיד לעצמי?',
  'משפט שיחזיק אותי היום',
  'מה עבד לי לאחרונה?',
  'מה אני מזכירה לעצמי כשקשה?',
];

/** שורת עידוד לכתיבה שמתחלפת לפי היום (לא חובה) */
export function promptFor(today: DateKey): string {
  const n = Number(today.replaceAll('-', '')) % PROMPTS.length;
  return PROMPTS[n];
}

function load(): NotesState {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return normalizeNotes(raw ? JSON.parse(raw) : null);
  } catch {
    return emptyNotes();
  }
}

/** hook: מצב הפתק ב-localStorage בלבד (בכל שינוי נשמר מיד) */
export function useNotes() {
  const [notes, setNotes] = useState<NotesState>(load);
  const ref = useRef(notes);
  const update = useCallback((fn: (n: NotesState) => NotesState) => {
    const next = fn(ref.current);
    ref.current = next;
    setNotes(next);
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    } catch {
      /* אחסון מלא או חסום: הפתק נשאר בזיכרון עד הסגירה */
    }
  }, []);
  return { notes, update };
}
