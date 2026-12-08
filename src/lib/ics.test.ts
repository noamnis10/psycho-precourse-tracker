import { describe, expect, it } from 'vitest';
import { buildIcs, escapeText, foldLine } from './ics';

const ics = buildIcs({ siteUrl: 'https://example.com/app/' });
const unfold = (s: string) => s.replace(/\r\n /g, '');

describe('reminders.ics', () => {
  it('מבנה תקין עם CRLF ו-VTIMEZONE של ירושלים', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('TZID:Asia/Jerusalem');
  });

  it('6 אירועים חוזרים: 4 מילים, כמותי, טקסט, ולכל אחד התראה בזמן האירוע', () => {
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe(6);
    expect((ics.match(/BEGIN:VALARM/g) ?? []).length).toBe(6);
    expect((ics.match(/TRIGGER:PT0S/g) ?? []).length).toBe(6);
  });

  it('מילים כל יום כולל שבת, כמותי וטקסט ראשון עד שישי, עד 23.1', () => {
    const text = unfold(ics);
    expect((text.match(/RRULE:FREQ=DAILY;UNTIL=20270123T215959Z/g) ?? []).length).toBe(4);
    expect((text.match(/BYDAY=SU,MO,TU,WE,TH,FR;UNTIL=20270123T215959Z/g) ?? []).length).toBe(2);
    expect(text).toContain('DTSTART;TZID=Asia/Jerusalem:20261208T080000');
    expect(text).toContain('DTSTART;TZID=Asia/Jerusalem:20261208T210000');
    expect(text).toContain('DTSTART;TZID=Asia/Jerusalem:20261208T180000');
    expect(text).toContain('DTSTART;TZID=Asia/Jerusalem:20261208T200000');
  });

  it('קישור לאתר גם ב-URL וגם בתיאור, והטקסטים בעברית', () => {
    const text = unfold(ics);
    expect(text).toContain('URL:https://example.com/app/');
    expect(text).toContain('DESCRIPTION:הגיע הזמן ללמוד מילים 📚\\nhttps://example.com/app/');
    expect(text).toContain('SUMMARY:זמן כמותי – תבדקי מה היעד של היום');
    expect(text).toContain('SUMMARY:טקסט בעברית');
  });

  it('אף שורה לא עוברת 75 בתים', () => {
    const enc = new TextEncoder();
    for (const line of ics.split('\r\n')) expect(enc.encode(line).length).toBeLessThanOrEqual(75);
  });
});

describe('ICS בלי קישור (מצב מקומי)', () => {
  const plain = buildIcs({});
  it('אין שדה URL, והתיאור מפנה לאפליקציה שבמסך הבית', () => {
    expect(plain).not.toMatch(/^URL:/m);
    expect(plain.replace(/\r\n /g, '')).toContain('לפתוח את האפליקציה מהמסך הבית');
    expect(plain).not.toContain('http');
  });
  it('שאר המבנה זהה: 6 אירועים עם התראה', () => {
    expect((plain.match(/BEGIN:VEVENT/g) ?? []).length).toBe(6);
    expect((plain.match(/TRIGGER:PT0S/g) ?? []).length).toBe(6);
  });
});

describe('ICS לפי שעות שהיא בחרה', () => {
  const custom = buildIcs({ times: { words: ['09:30', '12:00', '16:45', '22:15'], math: '18:00', text: '20:00' } }).replace(/\r\n /g, '');
  it('אירועי המילים מופיעים בשעות שנבחרו, ולא בשעות ברירת המחדל', () => {
    for (const t of ['093000', '120000', '164500', '221500']) expect(custom).toContain(`DTSTART;TZID=Asia/Jerusalem:20261208T${t}`);
    for (const t of ['080000', '130000', '170000', '210000']) expect(custom).not.toContain(`DTSTART;TZID=Asia/Jerusalem:20261208T${t}`);
  });
  it('כמותי וטקסט נשארים בשעותיהם', () => {
    expect(custom).toContain('DTSTART;TZID=Asia/Jerusalem:20261208T180000');
    expect(custom).toContain('DTSTART;TZID=Asia/Jerusalem:20261208T200000');
  });
});

describe('עזרי ICS', () => {
  it('קיפול לא חותך תו עברי באמצע ושומר על התוכן', () => {
    const long = 'SUMMARY:' + 'שלום עולם '.repeat(20);
    expect(unfold(foldLine(long))).toBe(long);
  });
  it('בריחה מתווים מיוחדים', () => {
    expect(escapeText('a,b;c\nd\\e')).toBe('a\\,b\;c\\nd\\\\e');
  });
});
