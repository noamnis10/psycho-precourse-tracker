import { ChapterList } from '../components/ChapterList';
import { downloadIcs } from '../lib/ics';
import { SITE_URL } from '../config/plan';
import { CHAPTER_IDS, PARTS } from '../lib/model';
import { chapterStatus, progressFraction } from '../lib/pace';
import { fullDays, textsRead, wordsStreak } from '../lib/streaks';
import type { DateKey } from '../lib/dates';
import { togglePart, type ProgressState } from '../state/progress';

interface Props {
  state: ProgressState;
  today: DateKey;
  readOnly: boolean;
  planId: string;
  mutate: (fn: (s: ProgressState) => ProgressState) => void;
}

export function ProgressScreen({ state, today, readOnly, planId, mutate }: Props) {
  const fraction = progressFraction(PARTS, state.done);
  const pct = Math.round(fraction * 100);
  const doneParts = PARTS.filter((p) => state.done[p.key] !== undefined).length;
  const items = CHAPTER_IDS.map((chapterId) => ({ chapterId, status: chapterStatus(chapterId, state.done) }));
  const streak = wordsStreak(state.words, today);

  return (
    <div className="screen">
      <section className="card">
        <div className="card-head">
          <h2>מתמטיקה</h2>
          <span className="counter">{pct}%</span>
        </div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="התקדמות במתמטיקה">
          <div className="bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <p className="hint">
          {doneParts} מתוך {PARTS.length} חלקים הושלמו
        </p>
      </section>

      <section className="card">
        <h2>סטטיסטיקה</h2>
        <div className="stats">
          <div className="stat">
            <strong>{streak}</strong>
            <span>{streak === 1 ? 'יום' : 'ימים'} ברצף מילים</span>
          </div>
          <div className="stat">
            <strong>{fullDays(state.words)}</strong>
            <span>ימים מלאים (4/4)</span>
          </div>
          <div className="stat">
            <strong>{textsRead(state.texts)}</strong>
            <span>טקסטים שנקראו</span>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>פרקים</h2>
          {!readOnly && <span className="hint">אפשר ללחוץ שוב כדי לבטל</span>}
        </div>
        <ChapterList
          items={items}
          done={state.done}
          readOnly={readOnly}
          onTogglePart={(key) => mutate((s) => togglePart(s, key, today))}
        />
      </section>

      {!readOnly && (
        <section className="card">
          <h2>תזכורות באייפון</h2>
          <p className="hint">
            מוסיפה ללוח השנה אירועים חוזרים עם התראה. כדאי לפתוח את הכפתור מ־Safari.
            אחרי ההוספה לבחור בלוח שנה ייעודי כדי שיהיה קל למחוק.
          </p>
          <button type="button" className="btn" onClick={() => downloadIcs(`${SITE_URL}?plan=${planId}`)}>
            הוסף תזכורות לאייפון
          </button>
          <p className="hint">
            אם הכפתור לא עובד, <a href={`${import.meta.env.BASE_URL}reminders.ics`}>אפשר להוריד את הקובץ הכללי</a>.
          </p>
        </section>
      )}
    </div>
  );
}
