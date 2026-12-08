// npm run ics: מייצר מחדש את public/reminders.ics לפי השעות בקובץ ההגדרות.
// הקובץ הסטטי הוא בלי קישור בכלל (ב-iOS קישור נפתח ב-Safari, והאחסון שלו נפרד מהאפליקציה שבמסך הבית).
// הכפתור באתר מייצר גרסה עם הקישור האישי רק כשיש plan (Supabase).
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildIcs } from '../src/lib/ics';

// SITE_URL=<כתובת> npm run ics  ← מייצר גרסה עם קישור (לא מומלץ בלי plan, ראו ics.ts)
const siteUrl = process.env.SITE_URL;
mkdirSync('public', { recursive: true });
writeFileSync('public/reminders.ics', buildIcs({ siteUrl }));
console.log(`reminders.ics נוצר (${siteUrl ? `קישור: ${siteUrl}` : 'בלי קישור'})`);
