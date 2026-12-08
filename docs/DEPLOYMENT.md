# פריסה

האתר סטטי ונפרס ל־**GitHub Pages** דרך GitHub Actions. אחרי כל דחיפה ל־`main` ה־workflow מריץ בדיקות, בונה ופורס.

> GitHub Pages מריפו פרטי דורש תוכנית בתשלום. בתוכנית חינמית הריפו חייב להיות **ציבורי**. זה בטוח כאן, כי בקוד אין סודות (ה־anon key ציבורי מטבעו, והמזהה האישי לא נשמר בריפו).

## הגדרה חד־פעמית

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. מגדירים משתני סביבה (ראו למטה).
3. מריצים את ה־workflow: **Actions → "פריסה ל-GitHub Pages" → Run workflow**, או דוחפים קומיט ל־`main`.

הכתובת: `https://<משתמש>.github.io/psycho-precourse-tracker/`

## משתני סביבה

**Settings → Secrets and variables → Actions → Variables** (לשונית *Variables*, לא *Secrets*, כי הערכים ציבוריים):

| משתנה | ערך |
|---|---|
| `VITE_SUPABASE_URL` | ה־Project URL של Supabase |
| `VITE_SUPABASE_ANON_KEY` | ה־anon (public) key |

הם נטמעים בקוד האתר בזמן הבנייה. אחרי שינוי משתנה צריך להריץ את ה־workflow מחדש.
בפיתוח מקומי: `cp .env.example .env.local` ומילוי הערכים (הקובץ ב־`.gitignore`).

## ה־workflows

| קובץ | מתי | מה |
|---|---|---|
| [`deploy.yml`](../.github/workflows/deploy.yml) | דחיפה ל־`main`, או ידנית | `npm ci` ← `npm test` ← `npm run build` ← העלאה ופריסה ל־Pages |
| [`ci.yml`](../.github/workflows/ci.yml) | Pull Request | typecheck, בדיקות ובנייה (בלי פריסה) |

בדיקה שנכשלת עוצרת את הפריסה, והגרסה הקיימת באוויר לא משתנה.

## כתובת בסיס ושם הריפו

`vite.config.ts` מגדיר `base: '/psycho-precourse-tracker/'`. אם משנים את שם הריפו, מעדכנים:
- `BASE` ב־`vite.config.ts`
- הקישורים לאייקונים ב־`index.html`
- `SITE_URL` ב־`src/config/plan.ts` (משמש לקישור האישי שבתזכורות כשיש plan)

## עדכון תוכן (נפוץ)

עדכון עמודי הלימוד והתרגול (`pages`/`practicePages`), או שינוי שעות: עורכים את `src/config/plan.ts`, מריצים `npm test`, ודוחפים ל־`main`. שעות תזכורות דורשות גם `npm run ics`.

## תקלות נפוצות

| תסמין | סיבה | פתרון |
|---|---|---|
| ה־workflow נכשל בשלב deploy עם "Pages not enabled" או 404 | Pages לא הופעל | שלב 1 בהגדרה החד־פעמית |
| דף לבן, שגיאות 404 בקונסולה | `base` לא תואם לשם הריפו | ראו "כתובת בסיס" |
| בתחתית האתר כתוב "נשמר במכשיר בלבד" | משתני הסביבה לא הוגדרו בזמן הבנייה | מגדירים ומריצים את ה־workflow מחדש |
| "הקישור לא מזוהה" | ה־plan לא קיים בשרת | מריצים את `insert` משלב 3 ב־[SUPABASE.md](SUPABASE.md) |
| שינוי לא מופיע בטלפון | service worker מציג גרסה ישנה | סוגרים ופותחים את האפליקציה פעמיים (העדכון אוטומטי) |
