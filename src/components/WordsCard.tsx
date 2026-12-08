import { useState } from 'react';
import { WORDS_MINUTES_PER_ROUND, WORDS_ROUNDS_PER_DAY } from '../config/plan';
import { daysHe } from '../lib/labels';
import { validateWordTimes } from '../lib/wordTimes';
import { withNums } from './Num';
import { Sheet } from './Sheet';

interface Props {
  rounds: boolean[];
  /** שעות הסבבים להצגה (ארבע, ממוינות) */
  times: string[];
  /** האם אלה שעות ברירת המחדל (אם כן, אין "חזרה לשעות המקוריות") */
  isDefaultTimes: boolean;
  streak: number;
  fullDays: number;
  onToggle?: (index: number) => void;
  /** שמירת שעות חדשות. null = חזרה לברירת המחדל */
  onChangeTimes?: (times: string[] | null) => void;
}

/** ארבעה סבבים = ארבעה עיגולים 1–4, כמו תשובות במבחן. מתחת לכל עיגול: שעת הסבב, שאפשר לשנות. */
export function WordsCard({ rounds, times, isDefaultTimes, streak, fullDays, onToggle, onChangeTimes }: Props) {
  const count = rounds.filter(Boolean).length;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string[]>(times);
  const [error, setError] = useState('');

  function open() {
    setDraft(times);
    setError('');
    setEditing(true);
  }

  function save() {
    const check = validateWordTimes(draft);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    onChangeTimes?.(check.times);
    setEditing(false);
  }

  function reset() {
    onChangeTimes?.(null);
    setEditing(false);
  }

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
            aria-label={`סבב ${i + 1}, ${times[i] ?? ''}`}
            className={`round${rounds[i] ? ' is-checked' : ''}`}
            onClick={() => onToggle?.(i)}
          >
            <span className="round-bubble"><span className="round-n num">{i + 1}</span></span>
            <span className="round-time num">{times[i]}</span>
          </button>
        ))}
      </div>

      {onChangeTimes &&
        (editing ? (
          <div className="times-edit">
            <p className="hint">בחרי שעה נוחה לכל סבב. הסבבים מסודרים לפי השעה.</p>
            {draft.map((t, i) => (
              <label key={i} className="time-row">
                <span>סבב <span className="num">{i + 1}</span></span>
                <input
                  type="time"
                  step={60}
                  value={t}
                  onChange={(e) => {
                    setDraft(draft.map((x, j) => (j === i ? e.target.value : x)));
                    setError('');
                  }}
                />
              </label>
            ))}
            {error && (
              <p className="note-err" role="alert">
                {error}
              </p>
            )}
            <p className="hint">
              התזכורות שכבר הוספת ליומן לא ישתנו מעצמן. אחרי השמירה: מסך התקדמות ← הוסף תזכורות לאייפון, ולמחוק את לוח השנה "פסיכומטרי" הישן.
            </p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={save}>
                שמירה
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                ביטול
              </button>
            </div>
            {!isDefaultTimes && (
              <button type="button" className="link-btn" onClick={reset}>
                חזרה לשעות המקוריות
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="link-btn" onClick={open}>
            שינוי שעות הסבבים
          </button>
        ))}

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
