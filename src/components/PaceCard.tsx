import { DATES, PACE_TARGET } from '../config/plan';
import { diffDays, formatDateHe, formatShortHe, type DateKey } from '../lib/dates';
import { daysHe } from '../lib/labels';
import type { TodayPlan } from '../lib/pace';
import { buildTrack, studyDayNumber, type ActivityInput } from '../lib/track';
import { DayTrack } from './DayTrack';
import { withNums } from './Num';

interface Headline {
  title: string;
  body?: string;
}

function headline(plan: TodayPlan, today: DateKey): Headline {
  if (plan.mode === 'before') {
    const d = diffDays(today, DATES.start);
    return {
      title: d === 1 ? 'מתחילים מחר' : `מתחילים ב־${formatDateHe(DATES.start)}`,
      body: 'זו תצוגה מקדימה של היום הראשון.',
    };
  }
  if (plan.mode === 'review') {
    return { title: 'ימי חזרה', body: 'בוחרים על מה לחזור. פרקים שלא הושלמו מופיעים ראשונים.' };
  }
  if (plan.mode === 'course') return { title: 'הקורס התחיל. בהצלחה!' };
  if (plan.allDone) {
    return { title: 'סיימת את כל הכמותי', body: 'נשאר רק לחזור על מה שבא לך עד הקורס.' };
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
    return { title: 'שבת – רק מילים היום', body: behind ? undefined : paceTitle };
  }
  if (pace?.kind === 'far-behind') {
    return {
      title: 'בואי נתמקד בהיום',
      body: `הפער מול התוכנית המקורית הוא ${daysHe(pace.days)}, וזה בסדר גמור. היעד היומי כבר מתחשב בזה ומתפזר על הימים שנשארו. מספיק לעשות את מה שמופיע היום.`,
    };
  }
  if (pace?.kind === 'behind') return { title: paceTitle, body: 'היעד של היום כבר מתחשב בזה.' };
  return { title: paceTitle };
}

function eyebrow(plan: TodayPlan): string {
  if (plan.mode === 'before') return 'לפני ההתחלה';
  if (plan.mode === 'review') return 'ימי חזרה';
  if (plan.mode === 'course') return 'הקורס התחיל';
  return plan.saturday ? 'שבת · יום קל' : '';
}

interface Props {
  plan: TodayPlan;
  today: DateKey;
  activity: ActivityInput;
}

/** ראש מסך "היום": מסלול הימים, כותרת המצב והספירה לאחור */
export function PaceCard({ plan, today, activity }: Props) {
  const h = headline(plan, today);
  const dayNo = studyDayNumber(today);
  const countdown =
    plan.daysToCourse > 0 ? `עוד ${daysHe(plan.daysToCourse)} לקורס` : plan.mode === 'course' ? '' : 'היום הקורס מתחיל';
  return (
    <section className="hero" aria-live="polite">
      <div className="hero-top">
        <span className="eyebrow">
          {dayNo ? withNums(`יום לימוד ${dayNo.n} מתוך ${dayNo.of}`) : eyebrow(plan)}
        </span>
        {countdown && <span className="eyebrow">{withNums(countdown)}</span>}
      </div>
      <DayTrack cells={buildTrack(today, activity)} today={today} />
      <h1 className="hero-title">
        <mark>{withNums(h.title)}</mark>
      </h1>
      {h.body && <p className="hero-body">{h.body}</p>}
      {plan.mode === 'study' && !plan.allDone && !plan.saturday && (
        <p className="hero-meta">
          {plan.projectedEnd
            ? withNums(`בקצב הזה תסיימי את הכמותי ב־${formatShortHe(plan.projectedEnd)} · היעד ${formatShortHe(PACE_TARGET)}`)
            : withNums(`נשארו ${daysHe(plan.remainingStudyDays)} ללימוד עד ${formatDateHe(DATES.mathEnd)}`)}
        </p>
      )}
    </section>
  );
}
