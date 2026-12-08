# ארכיטקטורה

## סטאק

| תחום | בחירה |
|---|---|
| אפליקציה | Vite + React 19 + TypeScript (אתר סטטי, בלי ספריית ניווט) |
| בדיקות | Vitest (בדיקות יחידה לפונקציות טהורות) |
| נתונים משותפים | Supabase (Postgres, תוכנית חינמית), דרך `supabase-js` ופונקציות RPC |
| גיבוי מקומי | `localStorage` |
| PWA | `vite-plugin-pwa` (manifest + service worker, עדכון אוטומטי) |
| גופנים | Assistant, Karantina, IBM Plex Mono, Gveret Levin דרך `@fontsource` (מקומיים, עובדים בלי רשת). ראו [DESIGN.md](DESIGN.md) |
| פריסה | GitHub Pages דרך GitHub Actions |

## מבנה הריפו

```
.
├─ README.md                  כניסה ראשית
├─ CLAUDE.md                  הנחיות לעבודה עם Claude Code על הריפו
├─ docs/                      התיעוד (כולל screenshots/)
├─ src/
│  ├─ config/plan.ts          הקובץ היחיד שמעדכנים: תאריכים, פרקים, משקלים, שעות תזכורות
│  ├─ config/encouragements.ts  מאגרי העידוד היומי (עורכים חופשי)
│  ├─ lib/                    לוגיקה טהורה, בלי React
│  │  ├─ dates.ts             "היום" לפי ירושלים, שבתות, ספירת ימי לימוד
│  │  ├─ weights.ts           משקל כל חלק (41 חלקים בנתונים הנוכחיים)
│  │  ├─ pace.ts              מנוע הקצב: יעד יומי, מד מצב, מצבי תקופה  (+ pace.test.ts)
│  │  ├─ streaks.ts           רצף מילים, ימים מלאים, מונה טקסטים        (+ streaks.test.ts)
│  │  ├─ encouragement.ts     בחירת העידוד היומי לפי תאריך ומצב                (+ encouragement.test.ts)
│  │  ├─ wordTimes.ts         שעות סבבי המילים: ברירת מחדל, בדיקה ומיון         (+ wordTimes.test.ts)
│  │  ├─ splash.ts            מסך הטעינה: זמן מינימלי והעלמה בהדרגה                  (+ splash.test.ts)
│  │  ├─ track.ts             מסלול 48 הימים (שבתות, חזרה, ימים עם סימון)  (+ track.test.ts)
│  │  ├─ ics.ts               מחולל קובץ לוח השנה                       (+ ics.test.ts)
│  │  ├─ supabase.ts          לקוח Supabase ועטיפות לשתי פונקציות ה-RPC
│  │  ├─ session.ts           זיהוי ה-plan מהכתובת, שמירה ב-localStorage
│  │  ├─ model.ts             החלקים (פרק בלי מבוא/תרגול לא מקבל חלק כזה), נבנים פעם אחת מהקונפיג
│  │  ├─ labels.ts            טקסטים בעברית (ימים, סטטוסים)
│  │  └─ useToday.ts          hook ל"היום" שמתעדכן בחצות ובחזרה לאפליקציה
│  ├─ state/
│  │  ├─ notes.ts             הפתק האישי: מצב, ארכיון והוק (localStorage בלבד)      (+ notes.test.ts)
│  │  ├─ progress.ts          מבנה מצב ההתקדמות ופעולות הסימון (טהור)
│  │  └─ useProgress.ts       hook: אחסון מקומי וסנכרון
│  ├─ screens/                Today · Progress · Encourage · Entry
│  ├─ components/             Sheet, DayTrack, PaceCard, WordsCard, ChapterList ועוד (ראו DESIGN.md)
│  └─ styles/app.css          כל העיצוב (משתני צבע וגופנים בראש הקובץ)
├─ supabase/schema.sql        טבלאות, RLS ופונקציות גישה
├─ scripts/
│  ├─ generate-ics.ts         npm run ics
│  └─ generate-icons.mjs      npm run icons (דורש Playwright)
├─ public/                    אייקונים, reminders.ics (נוצר)
└─ .github/workflows/         deploy.yml (פריסה), ci.yml (בדיקות ב-PR)
```

**כלל מנחה:** כל הלוגיקה החשובה (`src/lib`) היא פונקציות טהורות בלי תלות ב־React, בדפדפן או ברשת, ולכן קל לבדוק אותה.
רכיבי React רק מציגים ומחברים.

## זרימת נתונים

```mermaid
flowchart LR
  UI[מסכים ורכיבים] -- mutate --> HP[useProgress]
  HP -- שמירה מיידית --> LS[(localStorage)]
  HP -- debounce 500ms / כל 30s / בחזרה לטאב / online --> SYNC{סנכרון}
  SYNC -- save_state / get_state --> RPC[Supabase RPC]
  RPC --> DB[(plans)]
  UI -- מחשב מתוך state --> ENGINE[lib/pace.ts]
```

המסך לא שומר דבר בעצמו: הוא קורא `mutate(fn)`, וה־hook שומר ב־`localStorage` מיד, מסמן "dirty" ושולח לשרת כשיש רשת.
כל מה שמוצג (יעד היום, מד מצב, רצף) **מחושב מחדש מהמצב** בכל רינדור, ואין ערכים נגזרים שנשמרים.

## מודל הנתונים

### מצב ההתקדמות (מסמך JSON אחד, `src/state/progress.ts`)

```ts
{
  v: 1,
  done:     { "8:study": "2026-12-10" },        // מפתח חלק → תאריך השלמה (אין מפתח = לא הושלם)
  words:    { "2026-12-10": [true,true,false,false] },  // תאריך → 4 סבבים
  texts:    { "2026-12-10": true },             // תאריך → נקרא טקסט
  extra:    { "2026-12-10": 1 },                // כמה חלקים נוספים ביקשה ב"רוצה להמשיך?"
  reviewed: { "4": "2027-01-21" },              // ימי חזרה: מספר פרק → "חזרתי"
  wordTimes: ["09:15","13:00","17:00","21:30"],  // אופציונלי: שעות הסבבים שבחרה (חסר = ברירת המחדל)
  updatedAt: "2026-12-10T08:30:00.000Z"
}
```

מפתח חלק: `"<מספר פרק>:study"` או `"<מספר פרק>:practice"`.
**שמירת תאריך השלמה (ולא רק true/false)** היא ההחלטה המרכזית: היא מאפשרת לקבע את יעד היום, לחשב את מד המצב, ולבטל סימון. ראו [DECISIONS.md](DECISIONS.md).

### Supabase

טבלה אחת: `plans(plan_id, state jsonb, updated_at)`, לגיבוי וסנכרון ההתקדמות.
אין גישה ישירה אליה. פירוט, שתי פונקציות ה־RPC ומודל האבטחה ב־[SUPABASE.md](SUPABASE.md).

## זהות וסשן

- `?plan=<uuid>` מזהה את התוכנית (אופציונלי, נדרש רק עם Supabase).
- `src/lib/session.ts` שומר אותו ב־`localStorage` (`psy:plan`), כך שפתיחה ללא פרמטרים ממשיכה מאותו מקום.
- **באייפון, Safari והאפליקציה שמוספה למסך הבית לא חולקים `localStorage`.** לכן, אם האפליקציה נפתחת בלי plan, מוצג מסך כניסה שבו מדביקים את הקישור פעם אחת.
- אין plan ויש שרת מוגדר → מסך כניסה. אין שרת מוגדר → עובד מקומית עם plan בשם `local`.
- plan שלא קיים בשרת → מסך "הקישור לא מזוהה".

מפתחות `localStorage`: `psy:notes` (הפתק האישי, **פרטי ולא מסונכרן**), `psy:plan`, `psy:state:<plan>` (המצב), `psy:dirty:<plan>` (יש שינויים שלא נשלחו).

## סנכרון (`src/state/useProgress.ts`)

כותבת אחת בלבד, ולכן **"הכותב האחרון מנצח"** על המסמך כולו, ללא מיזוג חכם:

1. כל שינוי נשמר מיד ב־`localStorage` ומסמן `dirty`.
2. אחרי 500ms (debounce), ואם יש רשת, נשלח לשרת (`save_state`). ה־dirty מתנקה רק אם המצב לא השתנה בזמן השליחה.
3. אם אין שינויים מקומיים: מושכים מהשרת (`get_state`), ואם ה־`updatedAt` שלו חדש יותר מהמקומי, מאמצים אותו.
4. הסנכרון רץ בטעינה, כל 30 שניות, בחזרה לטאב ובאירוע `online`.
5. בלי רשת: הכול ממשיך לעבוד מקומית, והסטטוס בתחתית המסך אומר "אין רשת".

**מגבלה ידועה:** עריכה במקביל משני מכשירים בלי רשת תיפתר לטובת הכתיבה האחרונה. זה מקרה נדיר עם משתמשת אחת.

**מעבר ממצב מקומי:** אם היא התחילה להשתמש בלי קישור אישי (plan בשם `local`) ואחר כך נפתח קישור עם plan, ההתקדמות המקומית עוברת אוטומטית אל ה־plan ומסומנת לשליחה לשרת (`loadInitial` ב־`useProgress.ts`). כך אפשר להתחיל בלי Supabase ולחבר אותו אחר כך בלי לאבד ימים.


## עמידות

- `normalizeState` (`src/state/progress.ts`) בודק כל שדה במסמך שנטען, וזורק ערכים פגומים בלי להפיל את האפליקציה.
- `ErrorBoundary` (`src/components/ErrorBoundary.tsx`) תופס קריסת רינדור ומציג מסך "משהו השתבש" עם טעינה מחדש ואיפוס (באישור).
- בלי רשת: service worker מאחסן את כל הקבצים והגופנים, והאפליקציה נפתחת ועובדת.

## זמן ואזור זמן

כל תאריך הוא מחרוזת `YYYY-MM-DD` של לוח השנה בירושלים. `todayKey()` ב־`src/lib/dates.ts` מחשב "היום" דרך `Intl.DateTimeFormat` עם `timeZone: 'Asia/Jerusalem'`, בלי קשר לאזור הזמן של המכשיר.
יום מתחלף בחצות שעון ירושלים. `useToday` מתעדכן כל 30 שניות ובחזרה לאפליקציה.
בשבת: `weekday(key) === 6`. חישובי תאריכים נעשים ב־UTC על תאריכי לוח שנה, ולכן אין בעיות של שעון קיץ.

## PWA

- `vite-plugin-pwa` מייצר `manifest.webmanifest` (`dir: rtl`, `lang: he`, `display: standalone`) ו־service worker שמאחסן את כל קבצי האתר, כך שהאפליקציה נפתחת גם בלי רשת.
- `base` הוא `/psycho-precourse-tracker/` (תיקון נדרש ל־GitHub Pages). אם משנים את שם הריפו, צריך לעדכן אותו ב־`vite.config.ts`, ב־`index.html` וב־`SITE_URL` (ראו [DEPLOYMENT.md](DEPLOYMENT.md#כתובת-בסיס-ושם-הריפו)).
- האייפון משתמש ב־`apple-touch-icon.png`. האייקונים נוצרים מ־`public/icon.svg` בעזרת `npm run icons`.

## עיצוב

קובץ CSS אחד (`src/styles/app.css`) עם משתנים בראש הקובץ, ואין ספריית UI חיצונית. העיצוב הוא "גיליון תשובות": עיגולים למילוי, מסלול ימים, דיו כחול על נייר. הרעיון, הצבעים, הגופנים והרכיבים מתועדים ב־[DESIGN.md](DESIGN.md).

## בדיקות

- `npm test` מריץ Vitest על `src/**/*.test.ts`: מנוע הקצב, רצפים, תאריכים ואזור זמן, מסלול הימים ומחולל ה־ICS.
- ה־`.github/workflows/deploy.yml` מריץ את הבדיקות לפני כל פריסה, ו־`ci.yml` מריץ typecheck, בדיקות ובנייה על כל Pull Request.
- ל־UI אין בדיקות אוטומטיות בריפו. הוא נבדק ידנית בדפדפן (מסך אייפון, תאריכים מדומים).
