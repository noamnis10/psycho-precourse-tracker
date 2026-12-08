import { ChapterList } from '../components/ChapterList';
import { withNums } from '../components/Num';
import { ProgressRuler } from '../components/ProgressRuler';
import { Sheet } from '../components/Sheet';
import { SITE_URL } from '../config/plan';
import type { DateKey } from '../lib/dates';
import { downloadIcs } from '../lib/ics';
import { daysHe } from '../lib/labels';
import { CHAPTER_IDS, PARTS } from '../lib/model';
import { chapterStatus, progressFraction } from '../lib/pace';
import { fullDays, textsRead, wordsStreak } from '../lib/streaks';
import { togglePart, type ProgressState } from '../state/progress';

interface Props {
  state: ProgressState;
  today: DateKey;
  readOnly: boolean;
  planId: string;
  mutate: (fn: (s: ProgressState) => ProgressState) => void;
}

export function ProgressScreen({ state, today, readOnly, planId, mutate }: Props) {
  const pct = Math.round(progressFraction(PARTS, state.done) * 100);
  const doneParts = PARTS.filter((p) => state.done[p.key] !== undefined).length;
  const items = CHAPTER_IDS.map((chapterId) => ({ chapterId, status: chapterStatus(chapterId, state.done) }));
  const streak = wordsStreak(state.words, today);

  return (
    <div className="screen">
      <section className="hero hero-progress">
        <span className="eyebrow">מתמטיקה</span>
        <p className="big" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="התקדמות במתמטיקה">
          <span className="num">{pct}</span>
          <span className="big-unit num">%</span>
        </p>
        <ProgressRuler done={state.done} />
        <p className="hint">{withNums(`${doneParts} מתוך ${PARTS.length} חלקים הושלמו. כל קטע ברוחב יחסי למשקל שלו.`)}</p>
      </section>

      <Sheet title="סטטיסטיקה">
        <dl className="leaders">
          <div>
            <dt>רצף מילים</dt>
            <dd>{streak === 0 ? <span className="num">0</span> : withNums(daysHe(streak))}</dd>
          </div>
          <div>
            <dt>ימים מלאים (4/4)</dt>
            <dd className="num">{fullDays(state.words)}</dd>
          </div>
          <div>
            <dt>טקסטים שנקראו</dt>
            <dd className="num">{textsRead(state.texts)}</dd>
          </div>
        </dl>
      </Sheet>

      <Sheet title="פרקים" aside={!readOnly ? 'לחיצה שוב מבטלת' : undefined}>
        <ChapterList items={items} done={state.done} readOnly={readOnly} onTogglePart={(key) => mutate((s) => togglePart(s, key, today))} />
      </Sheet>

      {!readOnly && (
        <Sheet title="תזכורות באייפון">
          <p className="hint">
            מוסיפה ללוח השנה אירועים חוזרים עם התראה. כדאי לפתוח את הכפתור מ־Safari. אחרי ההוספה לבחור בלוח שנה ייעודי כדי שיהיה קל למחוק.
          </p>
          <button type="button" className="btn" onClick={() => downloadIcs(`${SITE_URL}?plan=${planId}`)}>
            הוסף תזכורות לאייפון
          </button>
          <p className="hint">
            אם הכפתור לא עובד, <a href={`${import.meta.env.BASE_URL}reminders.ics`}>אפשר להוריד את הקובץ הכללי</a>.
          </p>
        </Sheet>
      )}
    </div>
  );
}
