import { DATES, REMINDER_TIMES, WORDS_MINUTES_PER_ROUND } from '../config/plan';

const CRLF = '\r\n';
const ENCODER = new TextEncoder();
const TZID = 'Asia/Jerusalem';
/** חותמת קבועה כדי שהקובץ הנוצר יהיה דטרמיניסטי (ובקומיטים לא יהיו שינויים מיותרים) */
const DTSTAMP = '20261201T000000Z';

/** קיפול שורות ל-75 בתים לפי RFC 5545, בלי לחתוך תו עברי באמצע */
export function foldLine(line: string): string {
  if (ENCODER.encode(line).length <= 75) return line;
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = ENCODER.encode(ch).length;
    if (bytes + b > limit) {
      out.push(current);
      current = '';
      bytes = 0;
      limit = 74; // שורת המשך מתחילה ברווח
    }
    current += ch;
    bytes += b;
  }
  out.push(current);
  return out.join(CRLF + ' ');
}

export const escapeText = (s: string): string =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

const compactDate = (key: string): string => key.replace(/-/g, '');
const compactTime = (hhmm: string): string => hhmm.replace(':', '') + '00';

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** סוף יום הסיום לפי ירושלים (UTC+2 בחורף) כ-UTC, בשביל UNTIL */
function untilUtc(endKey: string): string {
  return `${compactDate(endKey)}T215959Z`;
}

const VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  `TZID:${TZID}`,
  'BEGIN:STANDARD',
  'DTSTART:19701025T020000',
  'TZOFFSETFROM:+0300',
  'TZOFFSETTO:+0200',
  'TZNAME:IST',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'BEGIN:DAYLIGHT',
  'DTSTART:19700327T020000',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0300',
  'TZNAME:IDT',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=FR;BYMONTHDAY=23,24,25,26,27,28,29',
  'END:DAYLIGHT',
  'END:VTIMEZONE',
];

interface EventSpec {
  uid: string;
  summary: string;
  time: string;
  minutes: number;
  rrule: string;
}

function vevent(e: EventSpec, siteUrl?: string): string[] {
  const description = siteUrl ? `${e.summary}\n${siteUrl}` : `${e.summary}\nלפתוח את האפליקציה מהמסך הבית`;
  return [
    'BEGIN:VEVENT',
    `UID:${e.uid}@psycho-precourse-tracker`,
    `DTSTAMP:${DTSTAMP}`,
    `DTSTART;TZID=${TZID}:${compactDate(DATES.start)}T${compactTime(e.time)}`,
    `DTEND;TZID=${TZID}:${compactDate(DATES.start)}T${compactTime(addMinutes(e.time, e.minutes))}`,
    `RRULE:${e.rrule}`,
    `SUMMARY:${escapeText(e.summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    ...(siteUrl ? [`URL:${siteUrl}`] : []),
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(e.summary)}`,
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
  ];
}

/** שעות האירועים: מילים (4), מתמטיקה וטקסט */
export interface IcsTimes {
  words: readonly string[];
  math: string;
  text: string;
}

export interface IcsOptions {
  /**
   * הקישור שייפתח מהתזכורת, עם ?plan=... בלבד.
   * בלי קישור אישי אין URL באירוע: ב-iOS קישור נפתח ב-Safari, שהאחסון שלו נפרד מהאפליקציה שבמסך הבית,
   * ולכן היא הייתה רואה אפליקציה ריקה. עם plan ההתקדמות מסתנכרנת בין שניהם.
   */
  siteUrl?: string;
  times?: IcsTimes;
}

/**
 * קובץ לוח שנה עם אירועים חוזרים מ-8.12 עד 23.1, כל אחד עם התראה בזמן האירוע:
 *  - מילים: 4 פעמים ביום, כל יום כולל שבת
 *  - כמותי (מתמטיקה) וטקסט: פעם ביום, ראשון עד שישי
 */
export function buildIcs({ siteUrl, times = REMINDER_TIMES }: IcsOptions): string {
  const until = untilUtc(DATES.bufferEnd);
  const sunToFri = `FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH,FR;UNTIL=${until}`;
  const events: EventSpec[] = [
    ...times.words.map((time, i) => ({
      uid: `words-${i + 1}`,
      summary: 'הגיע הזמן ללמוד מילים 📚',
      time,
      minutes: WORDS_MINUTES_PER_ROUND,
      rrule: `FREQ=DAILY;UNTIL=${until}`,
    })),
    { uid: 'math', summary: 'זמן כמותי – תבדקי מה היעד של היום', time: times.math, minutes: 15, rrule: sunToFri },
    { uid: 'text', summary: 'טקסט בעברית', time: times.text, minutes: 15, rrule: sunToFri },
  ];

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//psycho-precourse-tracker//HE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText('פסיכומטרי')}`,
    `X-WR-TIMEZONE:${TZID}`,
    ...VTIMEZONE,
    ...events.flatMap((e) => vevent(e, siteUrl)),
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** מוריד את הקובץ מהדפדפן (עובד ב-Safari: נפתח חלון "הוספה ללוח שנה") */
export function downloadIcs(siteUrl?: string, times?: IcsTimes): void {
  const blob = new Blob([buildIcs({ siteUrl, times })], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'reminders.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
