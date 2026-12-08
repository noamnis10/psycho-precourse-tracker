# מעקב וקצב לטרום קורס פסיכומטרי

[![פריסה](https://github.com/noamnis10/psycho-precourse-tracker/actions/workflows/deploy.yml/badge.svg)](https://github.com/noamnis10/psycho-precourse-tracker/actions/workflows/deploy.yml)

אפליקציית ווב קטנה (PWA, עברית, RTL, מותאמת לאייפון) שעוזרת לעבור את חומר הטרום קורס של יואל גבע **בזמן ובלי להתפזר**.
היא **לא** אפליקציית לימוד. היא לוח זמנים ומעקב התקדמות, בשימוש של כ־30 שניות ביום.
היא מעוצבת כמו **דף התשובות של המבחן**: ארבעת סבבי המילים הם עיגולים 1–4 שממלאים, ובראש המסך מסלול של 48 הימים עד הקורס.

- **היום:** מד מצב ("את בקצב ✓"), ספירה לאחור לקורס, 4 סבבי מילים עם רצף, יעד המתמטיקה להיום, טקסט, והודעת עידוד.
- **התקדמות:** פס התקדמות לפי משקל, 22 הפרקים (אפשר לבטל סימון), רצף וסטטיסטיקה.
- **עידוד יומי:** כל יום מופיעה לה הודעה חדשה, בסגנון הדיבור שלך. בשבת ובימי פיגור היא מותאמת (מנוחה, הרגעה).
- **קצב חכם:** היעד היומי מחושב מחדש כל בוקר ממה שנשאר, ולכן יום שפוספס מתפזר על הימים הבאים ולא נצבר חוב.
- **תזכורות באייפון** דרך לוח שנה, בלי Web Push.

תאריכים: התחלה **8.12.2026** · יעד סיום מתמטיקה **19.1.2027** · חזרה 20–23.1 · הקורס **24.1.2027**. שבת היא יום קל (מילים בלבד).

## צילומי מסך

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/today.png" width="175" alt="מסך היום"><br><sub>היום</sub></td>
    <td align="center"><img src="docs/screenshots/progress.png" width="175" alt="מסך התקדמות"><br><sub>התקדמות</sub></td>
    <td align="center"><img src="docs/screenshots/saturday.png" width="175" alt="מסך שבת"><br><sub>שבת</sub></td>
    <td align="center"><img src="docs/screenshots/review.png" width="175" alt="ימי חזרה"><br><sub>ימי חזרה (20–23.1)</sub></td>
  </tr>
</table>

## תיעוד

| | |
|---|---|
| [docs/SPEC.md](docs/SPEC.md) | מפרט המוצר: מה ולמה |
| [docs/PACE-ENGINE.md](docs/PACE-ENGINE.md) | איך מחושבים היעד היומי ומד המצב |
| [docs/ENCOURAGEMENT.md](docs/ENCOURAGEMENT.md) | העידוד היומי: איך נבחר, איך עורכים, פרטיות |
| [docs/DESIGN.md](docs/DESIGN.md) | העיצוב: "גיליון תשובות", צבעים, גופנים, רכיבים |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | מבנה הקוד, נתונים, סנכרון, PWA |
| [docs/SUPABASE.md](docs/SUPABASE.md) | הקמת השרת ומודל האבטחה |
| [docs/REMINDERS.md](docs/REMINDERS.md) | תזכורות באייפון |
| [docs/UPDATING.md](docs/UPDATING.md) | עדכון אחרי שהיא כבר משתמשת: מה בטוח ומה דורש זהירות |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | פריסה, משתני סביבה, תקלות |
| [docs/DECISIONS.md](docs/DECISIONS.md) | ההחלטות המשמעותיות ולמה |

## סטטוס

| | |
|---|---|
| ✅ מנוע הקצב, מסכים, סנכרון, ICS, PWA | הושלם ונבדק (בדיקות יחידה ובדיקות דפדפן) |
| ✅ סכמת Supabase | נבדקה על Postgres 16 כמשתמש `anon` |
| ⏳ חיבור Supabase (אופציונלי) | גיבוי וסנכרון ההתקדמות בין מכשירים. בלעדיו האתר עובד מקומית במכשיר אחד. ראו [docs/SUPABASE.md](docs/SUPABASE.md) |
| ⏳ הפעלת GitHub Pages | Settings → Pages → Source: GitHub Actions ([פירוט](docs/DEPLOYMENT.md)) |
| ⏳ מילוי `pages` ו־`questions` | כל פרק בקובץ ההגדרות ריק כרגע, ולכן כל החלקים שווים במשקל |
| ⚠️ לא נבדק על אייפון אמיתי | הורדת ה־ICS והוספה למסך הבית ([פירוט](docs/REMINDERS.md#מה-לא-נבדק)) |

מגבלות ידועות: מי שמחזיק בקישור האישי יכול לערוך, ועריכה במקביל משני מכשירים בלי רשת לא ממוזגת. ראו [docs/SUPABASE.md](docs/SUPABASE.md#מגבלות-מוכרות) ו־[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#סנכרון-srcstateuseprogressts).

## הרצה מקומית

דורש Node 22 ומעלה.

```bash
npm install
npm run dev          # שרת פיתוח
npm test             # בדיקות יחידה (Vitest)
npm run typecheck    # בדיקת טיפוסים
npm run build        # בנייה ל-dist
npm run ics          # יצירת public/reminders.ics מחדש
```

בלי הגדרות Supabase האפליקציה עובדת במצב מקומי בלבד (הכול ב־`localStorage`). לחיבור לשרת: `cp .env.example .env.local` ומילוי שני הערכים.

## עדכון הגדרות

כל ההגדרות נמצאות בקובץ אחד: [`src/config/plan.ts`](src/config/plan.ts). אין צורך לגעת בקוד אחר.

### עמודים ושאלות לכל פרק
לכל פרק יש `pages` (חלק הלימוד) ו־`questions` (חלק התרגול). כרגע `null`, ואז כל החלקים שווים במשקל.

```ts
{ id: 8, title: 'חזקות', pages: 14, questions: 36 },
```

- משקל לימוד = `pages × PAGE_COEF`, משקל תרגול = `questions × QUESTION_COEF`. את `WEIGHTS` אפשר לשנות (למשל `QUESTION_COEF: 0.5`).
- אפשר למלא רק חלק מהפרקים. פרק שלא מולא מקבל את ממוצע החלקים מאותו סוג, ולא משקל אפס.
- אחרי העדכון: `npm test`, ודחיפה ל־`main` (הפריסה אוטומטית).

### עידוד יומי
`src/config/encouragements.ts`: ההודעות לפי סוג יום. עורכים חופשי, ו־`npm test` בודק שאין כפילויות ושהמאגר מספיק עד הקורס. פירוט: [docs/ENCOURAGEMENT.md](docs/ENCOURAGEMENT.md).

### שעות תזכורות
`REMINDER_TIMES` באותו קובץ. ברירת מחדל: מילים 08:00, 13:00, 17:00, 21:00 · כמותי 18:00 · טקסט 20:00.
**את שעות סבבי המילים היא יכולה לשנות בעצמה** באפליקציה (מסך היום ← "שינוי שעות הסבבים"), והתזכורות ביומן ייווצרו לפי השעות שבחרה. שינוי ב־`plan.ts` משפיע רק על מי שלא שינתה.
אחרי שינוי שעות ב־`plan.ts`: `npm run ics`, קומיט ודחיפה, ובאייפון מוחקים את לוח השנה הישן ומוסיפים מחדש.

## הוספה לאייפון

**הסדר חשוב.** בלי Supabase, ההתקדמות נשמרת בנפרד ב־Safari ובאפליקציה שבמסך הבית (iOS לא משתף ביניהם אחסון). לכן:

1. פותחים את הקישור ב־**Safari**. **עוד לא מסמנים כלום.**
2. **תזכורות:** מסך **התקדמות** ← **הוסף תזכורות לאייפון** ← **הוסף הכול**, ובוחרים לוח שנה ייעודי "פסיכומטרי" (נוצר מראש ב־לוח שנה ← לוחות שנה ← הוסף לוח שנה, כדי שיהיה קל למחוק).
3. **מסך הבית:** שיתוף ← **הוסף למסך הבית**.
4. **מעכשיו משתמשים רק באייקון שבמסך הבית.** שם ההתקדמות נשמרת.

התזכורות בלוח השנה הן בלי קישור, כי קישור היה נפתח ב־Safari, ושם ההתקדמות נפרדת. בטלפון: פותחים את האייקון. עם Supabase וקישור אישי ההתקדמות מסתנכרנת, והאייקון והקישור חולקים אותה.

פירוט, שעות ופתרון תקלות: [docs/REMINDERS.md](docs/REMINDERS.md).

## הקישורים

- **בלי Supabase:** `https://noamnis10.github.io/psycho-precourse-tracker/`. ההתקדמות נשמרת במכשיר שבו נפתח.
- **עם Supabase (גיבוי וסנכרון):** `https://noamnis10.github.io/psycho-precourse-tracker/?plan=<uuid>`. ההתקדמות שכבר נשמרה במכשיר עוברת אוטומטית אל הקישור האישי.

ה־`<uuid>` הוא הסוד של הקישור ולכן **לא נשמר בריפו**. הוא נוצר בהקמת Supabase ([docs/SUPABASE.md](docs/SUPABASE.md)).

## מבנה הריפו

```
src/config/plan.ts   כל ההגדרות: תאריכים, פרקים, משקלים, שעות
src/lib/             לוגיקה טהורה: pace (מנוע הקצב), weights, dates, streaks, ics
src/state/           מצב ההתקדמות וסנכרון localStorage ↔ Supabase
src/screens/         היום · התקדמות · עידוד · כניסה
src/components/      רכיבי UI (Sheet, DayTrack, WordsCard, ...)
supabase/schema.sql  טבלאות, RLS ופונקציות גישה
scripts/             generate-ics.ts, generate-icons.mjs
docs/                תיעוד מלא וצילומי מסך
.github/workflows/   deploy.yml (פריסה), ci.yml (בדיקות ב-PR)
```

מפה מפורטת: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#מבנה-הריפו).

## עבודה על הקוד

- ענף ראשי: `main`. דחיפה אליו מפעילה בדיקות ופריסה, ובדיקה שנכשלת עוצרת את הפריסה.
- הודעות קומיט בעברית, קטנות וממוקדות.
- לוגיקה חדשה נכנסת ל־`src/lib` כפונקציה טהורה עם בדיקה, ולא ישירות לרכיב React.
- הנחיות לעבודה עם Claude Code: [CLAUDE.md](CLAUDE.md).
