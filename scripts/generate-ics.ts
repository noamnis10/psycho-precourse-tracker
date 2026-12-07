// npm run ics: מייצר מחדש את public/reminders.ics לפי השעות בקובץ ההגדרות.
// הקובץ הסטטי מקשר לאתר בלי מזהה אישי. הכפתור באתר מייצר גרסה עם הקישור האישי.
import { mkdirSync, writeFileSync } from 'node:fs';
import { SITE_URL } from '../src/config/plan';
import { buildIcs } from '../src/lib/ics';

const siteUrl = process.env.SITE_URL ?? SITE_URL;
mkdirSync('public', { recursive: true });
writeFileSync('public/reminders.ics', buildIcs({ siteUrl }));
console.log(`reminders.ics נוצר (קישור: ${siteUrl})`);
