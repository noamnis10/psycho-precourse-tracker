import { DATES } from '../config/plan';
import { formatDayHe } from '../lib/dates';
import { trackIndex, type TrackCell } from '../lib/track';

/** where: start/end = נצמד לקצה המסלול · before = התווית יושבת לפני הסימן (בכיוון ימים מוקדמים), כדי שלא תתנגש בתווית הקורס */
const LABELS: { date: string; text: string; where: 'start' | 'before' | 'end' }[] = [
  { date: DATES.start, text: '8.12', where: 'start' },
  { date: DATES.mathEnd, text: '19.1', where: 'before' },
  { date: DATES.courseStart, text: '24.1', where: 'end' },
];

const kindName = { study: 'יום לימוד', rest: 'שבת', review: 'יום חזרה', course: 'תחילת הקורס' } as const;

/**
 * מסלול הימים, כמו פסי התזמון בשולי גיליון תשובות: סימן אחד לכל יום מ־8.12 עד תחילת הקורס.
 * שבת נמוכה וריקה, יום חזרה מקווקו, יום הקורס גבוה, והיום מסומן בטוש.
 * ימים שעברו בלי סימון נשארים ריקים (בלי אדום ובלי "כישלון").
 * הזמן זורם מימין לשמאל, כמו הקריאה בעברית.
 */
export function DayTrack({ cells, today }: { cells: TrackCell[]; today: string }) {
  const total = cells.length;
  const todayIdx = cells.findIndex((c) => c.state === 'today');
  const pos = (i: number) => `${((i + 0.5) / total) * 100}%`;
  const todayCell = todayIdx >= 0 ? cells[todayIdx] : null;
  return (
    <div className="track" role="img" aria-label={`מסלול ${total} ימים עד תחילת הקורס. היום: ${formatDayHe(today)}`}>
      <div className="track-ticks">
        {cells.map((c) => (
          <i key={c.date} className={`tick tick-${c.kind} is-${c.state}`} title={`${formatDayHe(c.date)} · ${kindName[c.kind]}`} />
        ))}
        {todayCell && (
          <span
            className={`track-today${todayIdx < 3 ? ' is-start' : todayIdx > total - 4 ? ' is-end' : ''}`}
            style={todayIdx < 3 || todayIdx > total - 4 ? undefined : { insetInlineStart: pos(todayIdx) }}
          >
            היום
          </span>
        )}
      </div>
      <div className="track-labels" aria-hidden="true">
        {LABELS.map((l) => {
          const i = trackIndex(l.date);
          const style =
            l.where === 'start' ? { insetInlineStart: 0 } : l.where === 'end' ? { insetInlineEnd: 0 } : { insetInlineStart: `${(i / total) * 100}%` };
          return (
            <span key={l.date} className={`track-label is-${l.where}`} style={style}>
              {l.text}
            </span>
          );
        })}
      </div>
      <p className="track-legend">
        <span><i className="key key-study" />יום לימוד</span>
        <span><i className="key key-rest" />שבת</span>
        <span><i className="key key-review" />חזרה</span>
        <span><i className="key key-course" />קורס</span>
      </p>
    </div>
  );
}
