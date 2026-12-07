import { DATES } from '../config/plan';
import { diffDays, formatDateHe, type DateKey } from '../lib/dates';
import { daysHe } from '../lib/labels';
import type { TodayPlan } from '../lib/pace';

interface Headline {
  tone: 'good' | 'calm' | 'soft';
  title: string;
  body?: string;
}

function headline(plan: TodayPlan, today: DateKey): Headline {
  if (plan.mode === 'before') {
    const d = diffDays(today, DATES.start);
    return {
      tone: 'soft',
      title: d === 1 ? 'מתחילים מחר' : `מתחילים ב־${formatDateHe(DATES.start)}`,
      body: 'זו תצוגה מקדימה של היום הראשון.',
    };
  }
  if (plan.mode === 'review') {
    return { tone: 'soft', title: 'ימי חזרה', body: 'בוחרים על מה לחזור. פרקים שלא הושלמו מופיעים ראשונים.' };
  }
  if (plan.mode === 'course') return { tone: 'good', title: 'הקורס התחיל. בהצלחה! 🎓' };
  if (plan.allDone) {
    return { tone: 'good', title: 'סיימת את כל המתמטיקה 🎉', body: 'נשאר רק לחזור על מה שבא לך עד הקורס.' };
  }
  const pace = plan.pace;
  const paceTitle =
    !pace || pace.kind === 'on'
      ? 'את בקצב ✓'
      : pace.kind === 'ahead'
        ? `${daysHe(pace.days)} לפני הקצב`
        : `${daysHe(pace.days)} מאחור`;
  if (plan.saturday) {
    const behind = pace?.kind === 'behind' || pace?.kind === 'far-behind';
    return { tone: 'soft', title: 'שבת – רק מילים היום', body: behind ? undefined : paceTitle };
  }
  if (pace?.kind === 'far-behind') {
    return {
      tone: 'calm',
      title: 'בואי נתמקד בהיום',
      body: `הפער מול התוכנית המקורית הוא ${daysHe(pace.days)}, וזה בסדר גמור. היעד היומי כבר מתחשב בזה ומתפזר על הימים שנשארו. מספיק לעשות את מה שמופיע היום.`,
    };
  }
  if (pace?.kind === 'behind') return { tone: 'calm', title: paceTitle, body: 'היעד של היום כבר מתחשב בזה.' };
  return { tone: 'good', title: paceTitle };
}

export function PaceCard({ plan, today }: { plan: TodayPlan; today: DateKey }) {
  const h = headline(plan, today);
  const countdown =
    plan.daysToCourse > 0 ? `עוד ${daysHe(plan.daysToCourse)} לקורס` : plan.mode === 'course' ? 'הקורס התחיל' : 'היום הקורס מתחיל';
  return (
    <section className={`card pace pace-${h.tone}`} aria-live="polite">
      <div className="pace-top">
        <span className="chip">{countdown}</span>
      </div>
      <h1 className="pace-title">{h.title}</h1>
      {h.body && <p className="pace-body">{h.body}</p>}
      {plan.mode === 'study' && !plan.allDone && !plan.saturday && (
        <p className="pace-meta">
          נשארו {daysHe(plan.remainingStudyDays)} ללימוד עד {formatDateHe(DATES.mathEnd)}
        </p>
      )}
    </section>
  );
}
