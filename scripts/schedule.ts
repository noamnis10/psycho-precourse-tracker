// npm run schedule: מדפיס (markdown) את הלוז המדומה לפי הנתונים שב-plan.ts:
// מה יופיע בכל יום אם היא עושה בדיוק את מה שהרשימה מבקשת. שימושי לבדיקה לפני שמשנים עמודים או מקדמים.
import { DATES, DAY_CAPACITY } from '../src/config/plan';
import { addDays, formatDateHe, isSaturday, studyDaysBetween, weekday } from '../src/lib/dates';
import { chapterTitle, partLabel } from '../src/lib/labels';
import { PARTS } from '../src/lib/model';
import { computeToday, type DoneMap } from '../src/lib/pace';

const HE_DAY = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת'];
const done: DoneMap = {};
const rows: string[] = [];
const loads: number[] = [];
let finish = '';

for (let d: string = DATES.start; d <= DATES.mathEnd; d = addDays(d, 1)) {
  const label = `${HE_DAY[weekday(d)]} ${formatDateHe(d).slice(0, -5)}`;
  if (isSaturday(d)) {
    rows.push(`| ${label} | שבת: רק מילים | | |`);
    continue;
  }
  const plan = computeToday({ today: d, parts: PARTS, done });
  plan.targetParts.forEach((p) => (done[p.key] = d));
  const weight = plan.targetParts.reduce((s, p) => s + p.weight, 0);
  if (weight > 0) loads.push(weight);
  if (!finish && Object.keys(done).length === PARTS.length) finish = d;
  const items = plan.targetParts.map((p) => `${chapterTitle(p.chapterId)} – ${partLabel(p.kind)} (${p.weight})`).join(' + ');
  rows.push(`| ${label} | ${items || 'סיימה, אפשר לחזור'} | ${weight || ''} | ${items ? plan.targetWeight.toFixed(1) : ''} |`);
}

const total = PARTS.reduce((s, p) => s + p.weight, 0);
const days = studyDaysBetween(DATES.start, DATES.mathEnd);
const mean = loads.reduce((s, x) => s + x, 0) / loads.length;
console.log(`# לוז מדומה

נוצר אוטומטית ב־\`npm run schedule\` לפי הנתונים ב־[\`src/config/plan.ts\`](../src/config/plan.ts). **זו הדמיה של מי שעושה בדיוק את מה שהרשימה מבקשת כל יום.**
בפועל היעד מחושב מחדש בכל בוקר ממה שנשאר, ולכן הלוז האמיתי יזוז לפי מה שנעשה בפועל.

- משקל כולל: **${total}** (עמודי לימוד + תרגול) · ${PARTS.length} חלקים · ${days} ימי לימוד עד ${formatDateHe(DATES.mathEnd)}
- **פרק ביום:** כל יום ממלאים חלקים לפי הסדר עד תקרה של **${DAY_CAPACITY}** עמודים (\`DAY_CAPACITY\`). פרק גדול מתפצל (מבוא היום, תרגול מחר), ופרקים קצרים משתלבים.
- מי שעוברת על הרשימה כל יום מסיימת ב־**${finish ? formatDateHe(finish) : '—'}**, ויש לה עתודה עד המועד (${formatDateHe(DATES.mathEnd)})
- עומס יומי: ממוצע **${mean.toFixed(1)}**, מקסימום **${Math.max(...loads)}**, מינימום **${Math.min(...loads)}**
- המספר בסוגריים הוא משקל החלק (עמודים). \`יעד\` הוא התקרה היומית של אותו בוקר.

| יום | מה ללמוד | עומס | יעד |
|---|---|---|---|
${rows.join('\n')}
`);
