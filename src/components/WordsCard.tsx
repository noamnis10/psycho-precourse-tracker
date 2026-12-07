import { WORDS_MINUTES_PER_ROUND, WORDS_ROUNDS_PER_DAY } from '../config/plan';
import { Tick } from './Check';
import { daysHe } from '../lib/labels';

interface Props {
  rounds: boolean[];
  streak: number;
  fullDays: number;
  onToggle?: (index: number) => void;
  readOnly?: boolean;
}

export function WordsCard({ rounds, streak, fullDays, onToggle, readOnly }: Props) {
  const count = rounds.filter(Boolean).length;
  return (
    <section className="card">
      <div className="card-head">
        <h2>מילים</h2>
        <span className="counter" aria-label={`${count} מתוך ${WORDS_ROUNDS_PER_DAY}`}>
          {count}/{WORDS_ROUNDS_PER_DAY}
        </span>
      </div>
      <p className="hint">{WORDS_ROUNDS_PER_DAY} סבבים של {WORDS_MINUTES_PER_ROUND} דקות. סבב אחד לפחות שומר על הרצף.</p>
      <div className="rounds" role="group" aria-label="סבבי מילים">
        {Array.from({ length: WORDS_ROUNDS_PER_DAY }, (_, i) => (
          <button
            key={i}
            type="button"
            role="checkbox"
            aria-checked={Boolean(rounds[i])}
            aria-label={`סבב ${i + 1}`}
            className={`round${rounds[i] ? ' is-checked' : ''}`}
            onClick={() => onToggle?.(i)}
            disabled={readOnly}
          >
            {rounds[i] ? <Tick /> : <span>{i + 1}</span>}
          </button>
        ))}
      </div>
      <div className="stats-line">
        <span>רצף: <strong>{streak === 0 ? '0' : daysHe(streak)}</strong></span>
        <span>ימים מלאים: <strong>{fullDays}</strong></span>
      </div>
    </section>
  );
}
