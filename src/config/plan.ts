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
  /**
   * מספר עמודי המבוא בפרק (חלק המבוא).
   * null = עוד לא מולא (מקבל את ממוצע שאר הפרקים) · 0 = אין מבוא בפרק (למשל פרק שהוא תרגול בלבד), ולכן אין חלק מבוא כלל.
   */
  pages: number | null;
  /**
   * מספר עמודי התרגול בפרק (חלק התרגול).
   * null = עוד לא מולא (מקבל את ממוצע שאר הפרקים) · 0 = אין תרגול בפרק, ולכן אין חלק תרגול כלל.
   */
  practicePages: number | null;
}

/** 22 פרקי המבוא, בסדר קבוע. לא לשנות סדר. */
export const CHAPTERS: ChapterConfig[] = [
  { id: 1, title: 'משוואות ואי־שוויונים', pages: 17, practicePages: 18 },
  { id: 2, title: 'שברים', pages: 30, practicePages: 17 },
  { id: 3, title: 'זוויות במישור ובמשולש', pages: 22, practicePages: 7 }, // איחוד של שני נושאים: זווית במישור וזווית במשולש
  { id: 4, title: 'ביטויים', pages: 15, practicePages: 18 },
  { id: 5, title: 'מבוא לשטח משולש', pages: 9, practicePages: 0 },
  { id: 6, title: 'ישרי זווית', pages: 7, practicePages: 2 },
  { id: 7, title: 'משוואות מרובות נעלמים', pages: 29, practicePages: 4 },
  { id: 8, title: 'חזקות', pages: 23, practicePages: 9 },
  { id: 9, title: 'מבוא לעצרת', pages: 0, practicePages: 2 }, // תרגול בלבד, אין מבוא
  { id: 10, title: 'כסף וזהב', pages: 14, practicePages: 5 },
  { id: 11, title: 'בעיות יחס', pages: 11, practicePages: 4 },
  { id: 12, title: 'שורשים', pages: 15, practicePages: 6 },
  { id: 13, title: 'דמיון', pages: 25, practicePages: 4 },
  { id: 14, title: 'מעגלים א', pages: 17, practicePages: 6 },
  { id: 15, title: 'אחוזים', pages: 24, practicePages: 5 },
  { id: 16, title: 'מרובעים א', pages: 26, practicePages: 0 },
  { id: 17, title: 'מעגלים ב', pages: 11, practicePages: 4 },
  { id: 18, title: 'ממוצע', pages: 15, practicePages: 4 },
  { id: 19, title: 'מרובעים ב', pages: 22, practicePages: 12 },
  { id: 20, title: 'מערכת צירים', pages: 8, practicePages: 1 },
  { id: 21, title: 'פעולות ממוצאות', pages: 11, practicePages: 4 },
  { id: 22, title: 'חיובי שלילי', pages: 15, practicePages: 5 },
];

/**
 * מקדמי משקל. משקל חלק המבוא = pages × PAGE_COEF, משקל חלק התרגול = practicePages × PRACTICE_COEF.
 * ברירת המחדל: עמוד תרגול שווה עמוד מבוא. אפשר לשנות (למשל 1.5 אם עמוד תרגול לוקח יותר זמן מעמוד מבוא).
 * אם הנתונים ריקים, כל החלקים שווים.
 */
export const WEIGHTS = {
  PAGE_COEF: 1,
  PRACTICE_COEF: 1,
} as const;

/**
 * "פרק ביום": התקרה היומית בעמודים (במשקל, כלומר עמודי מבוא + תרגול כפול המקדמים).
 * כל יום ממלאים חלקים לפי הסדר עד התקרה: פרק של עד 30 עמודים הוא יום אחד, פרק גדול מתפצל (מבוא היום, תרגול מחר),
 * ופרקים קצרים משתלבים (כמה באותו יום). זה גם הלוז שמולו נמדד "מד המצב".
 * אם היא מתאחרת מאוד, התקרה עולה מעצמה כדי שהכמותי יסתיים עד 19.1 (ראו docs/PACE-ENGINE.md).
 * חל רק כשמולאו נתוני עמודים. בלי נתונים כל החלקים שווים והחישוב לפי יעד ליניארי.
 */
export const DAY_CAPACITY = 30;

/**
 * היעד לסיום הכמותי שמולו נמדד מד המצב. כל עוד אפשר לסיים עד אליו בקצב של פרק ביום, היא "בקצב".
 * משפיע רק על ההודעה: לא על הרשימה היומית, לא על הסימונים ולא על מסלול הימים (המועד האחרון נשאר DATES.mathEnd).
 */
export const PACE_TARGET = '2027-01-10';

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
