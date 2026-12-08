import { ChapterList } from '../components/ChapterList';
import { withNums } from '../components/Num';
import { ProgressRuler } from '../components/ProgressRuler';
import { Sheet } from '../components/Sheet';
import { SITE_URL } from '../config/plan';
import type { DateKey } from '../lib/dates';
import { REMINDER_TIMES } from '../config/plan';
import { downloadIcs } from '../lib/ics';
import { resolveWordTimes } from '../lib/wordTimes';
import { daysHe } from '../lib/labels';
import { CHAPTER_IDS, hasPractice, hasStudy, partsOfChapter, PARTS } from '../lib/model';
import { LOCAL_PLAN } from '../lib/session';
import { chapterStatus, progressFraction } from '../lib/pace';
import { fullDays, textsRead, wordsStreak } from '../lib/streaks';
import { togglePart, type ProgressState } from '../state/progress';

interface Props {
  state: ProgressState;
  today: DateKey;
  planId: string;
  mutate: (fn: (s: ProgressState) => ProgressState) => void;
}

export function ProgressScreen({ state, today, planId, mutate }: Props) {
  const pct = Math.round(progressFraction(PARTS, state.done) * 100);
  const doneParts = PARTS.filter((p) => state.done[p.key] !== undefined).length;
  const items = CHAPTER_IDS.map((chapterId) => ({
    chapterId,
    status: chapterStatus(partsOfChapter(chapterId), state.done),
    hasPractice: hasPractice(chapterId),
    hasStudy: hasStudy(chapterId),
  }));
  const streak = wordsStreak(state.words, today);

  return (
    <div className="screen">
      <section className="hero hero-progress">
        <span className="eyebrow">כמותי</span>
        <p className="big" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="התקדמות בחלק הכמותי">
          <span className="num">{pct}</span>
          <span className="big-unit num">%</span>
        </p>
        <ProgressRuler done={state.done} />
        <p className="hint">{withNums(`${doneParts} מתוך ${PARTS.length} חלקים הושלמו. כל קטע ברוחב יחסי למשקל שלו.`)}</p>
      </section>

      <Sheet title="הסטטיסטיקה שלך">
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

      <Sheet title="פרקים" aside="לחיצה שוב מבטלת">
        <ChapterList items={items} done={state.done} onTogglePart={(key) => mutate((s) => togglePart(s, key, today))} />
      </Sheet>

      <Sheet title="תזכורות באייפון">
        <p className="hint">
          מוסיפה ללוח השנה אירועים חוזרים עם התראה. כדאי לפתוח את הכפתור מ־Safari. אחרי ההוספה לבחור בלוח שנה ייעודי כדי שיהיה קל למחוק.
        </p>
        {/* קישור בתוך האירוע רק עם plan אישי (מסונכרן בין Safari למסך הבית). ראו ics.ts */}
        <button type="button" className="btn" onClick={() =>
            downloadIcs(planId === LOCAL_PLAN ? undefined : `${SITE_URL}?plan=${planId}`, { ...REMINDER_TIMES, words: resolveWordTimes(state.wordTimes) })
          }
        >
          הוסף תזכורות לאייפון
        </button>
        <p className="hint">
          אם הכפתור לא עובד, <a href={`${import.meta.env.BASE_URL}reminders.ics`}>אפשר להוריד את הקובץ הכללי</a>.
        </p>
        {planId === LOCAL_PLAN && (
          <p className="hint">
            ההתקדמות נשמרת בנפרד ב־Safari ובאפליקציה שבמסך הבית. אחרי שהוספת למסך הבית, כדאי להשתמש רק באייקון.
          </p>
        )}
      </Sheet>
    </div>
  );
}
