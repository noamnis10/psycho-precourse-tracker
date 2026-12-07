/**
 * קובץ ההגדרות היחיד של האפליקציה.
 * כאן מעדכנים: תאריכים, מספר עמודים ושאלות לכל פרק, מקדמי משקל, ושעות תזכורות.
 * אחרי שינוי שעות תזכורות: npm run ics
 */

export const TIME_ZONE = 'Asia/Jerusalem';

/** כתובת האתר הפרוס (משמשת בקישורים בתוך תזכורות לוח השנה) */
export const SITE_URL = 'https://noamnis10.github.io/psycho-precourse-tracker/';

/** כל התאריכים בפורמט YYYY-MM-DD, לפי אזור הזמן של ירושלים */
export const DATES = {
  /** יום ראשון של התוכנית */
  start: '2026-12-08',
  /** יעד סיום המתמטיקה (כולל) */
  mathEnd: '2027-01-19',
  /** ימי חזרה (באפר), כולל */
  bufferStart: '2027-01-20',
  bufferEnd: '2027-01-23',
  /** תחילת הקורס */
  courseStart: '2027-01-24',
} as const;

export interface ChapterConfig {
  id: number;
  title: string;
  /** מספר עמודים בפרק (חלק הלימוד). null = עוד לא מולא */
  pages: number | null;
  /** מספר שאלות בפרק (חלק התרגול). null = עוד לא מולא */
  questions: number | null;
}

/** 22 פרקי המבוא, בסדר קבוע. לא לשנות סדר. */
export const CHAPTERS: ChapterConfig[] = [
  { id: 1, title: 'משוואות ואי־שוויונים', pages: null, questions: null },
  { id: 2, title: 'שברים', pages: null, questions: null },
  { id: 3, title: 'זוויות במישור ובמשולש', pages: null, questions: null },
  { id: 4, title: 'ביטויים', pages: null, questions: null },
  { id: 5, title: 'מבוא לשטח משולש', pages: null, questions: null },
  { id: 6, title: 'ישרי זווית', pages: null, questions: null },
  { id: 7, title: 'משוואות מרובות נעלמים', pages: null, questions: null },
  { id: 8, title: 'חזקות', pages: null, questions: null },
  { id: 9, title: 'מבוא לעצרת', pages: null, questions: null },
  { id: 10, title: 'כסף וזהב', pages: null, questions: null },
  { id: 11, title: 'בעיות יחס', pages: null, questions: null },
  { id: 12, title: 'שורשים', pages: null, questions: null },
  { id: 13, title: 'דמיון', pages: null, questions: null },
  { id: 14, title: 'מעגלים א', pages: null, questions: null },
  { id: 15, title: 'אחוזים', pages: null, questions: null },
  { id: 16, title: 'מרובעים א', pages: null, questions: null },
  { id: 17, title: 'מעגלים ב', pages: null, questions: null },
  { id: 18, title: 'ממוצע', pages: null, questions: null },
  { id: 19, title: 'מרובעים ב', pages: null, questions: null },
  { id: 20, title: 'מערכת צירים', pages: null, questions: null },
  { id: 21, title: 'פעולות ממוצאות', pages: null, questions: null },
  { id: 22, title: 'חיובי שלילי', pages: null, questions: null },
];

/**
 * מקדמי משקל. משקל חלק הלימוד = pages × PAGE_COEF, משקל חלק התרגול = questions × QUESTION_COEF.
 * ברירת המחדל מניחה ששאלה אחת "שווה" בערך עמוד אחד. אפשר לשנות (למשל 0.5 אם שאלה קצרה מעמוד).
 * אם הנתונים ריקים, כל החלקים שווים.
 */
export const WEIGHTS = {
  PAGE_COEF: 1,
  QUESTION_COEF: 1,
} as const;

/** מילים: סבבים ביום */
export const WORDS_ROUNDS_PER_DAY = 4;
export const WORDS_MINUTES_PER_ROUND = 15;

/** שעות תזכורות בלוח השנה (שעון ירושלים). אחרי שינוי: npm run ics */
export const REMINDER_TIMES = {
  words: ['08:00', '13:00', '17:00', '21:00'],
  math: '18:00',
  text: '20:00',
} as const;

/** אחרי כמה ימי פיגור מציגים הודעה מרגיעה */
export const FAR_BEHIND_DAYS = 3;
