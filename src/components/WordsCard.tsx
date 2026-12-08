import { REMINDER_TIMES, WORDS_MINUTES_PER_ROUND, WORDS_ROUNDS_PER_DAY } from '../config/plan';
import { daysHe } from '../lib/labels';
import { withNums } from './Num';
import { Sheet } from './Sheet';

interface Props {
  rounds: boolean[];
  streak: number;
  fullDays: number;
  onToggle?: (index: number) => void;
  readOnly?: boolean;
}

/** ארבעה סבבים = ארבעה עיגולים 1–4, כמו תשובות במבחן. מתחת לכל עיגול: שעת התזכורת שלו. */
export function WordsCard({ rounds, streak, fullDays, onToggle, readOnly }: Props) {
  const count = rounds.filter(Boolean).length;
  return (
    <Sheet title="מילים" aside={<span className="num" aria-label={`${count} מתוך ${WORDS_ROUNDS_PER_DAY}`}>{count}/{WORDS_ROUNDS_PER_DAY}</span>}>
      <p className="hint">
        {withNums(`${WORDS_ROUNDS_PER_DAY} סבבים של ${WORDS_MINUTES_PER_ROUND} דקות. סבב אחד לפחות שומר על הרצף.`)}
      </p>
      <div className="rounds" role="group" aria-label="סבבי מילים">
        {Array.from({ length: WORDS_ROUNDS_PER_DAY }, (_, i) => (
          <button
            key={i}
            type="button"
            role="checkbox"
            aria-checked={Boolean(rounds[i])}
            aria-label={`סבב ${i + 1}, ${REMINDER_TIMES.words[i] ?? ''}`}
            className={`round${rounds[i] ? ' is-checked' : ''}`}
            onClick={() => onToggle?.(i)}
            disabled={readOnly}
          >
            <span className="round-bubble"><span className="round-n num">{i + 1}</span></span>
            <span className="round-time num">{REMINDER_TIMES.words[i]}</span>
          </button>
        ))}
      </div>
      <dl className="leaders">
        <div>
          <dt>רצף</dt>
          <dd>{streak === 0 ? <span className="num">0</span> : withNums(daysHe(streak))}</dd>
        </div>
        <div>
          <dt>ימים מלאים (4/4)</dt>
          <dd className="num">{fullDays}</dd>
        </div>
      </dl>
    </Sheet>
  );
}
