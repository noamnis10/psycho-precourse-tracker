import { ChapterList } from '../components/ChapterList';
import { MathCard } from '../components/MathCard';
import { MessageCard } from '../components/MessageCard';
import { PaceCard } from '../components/PaceCard';
import { TextCard } from '../components/TextCard';
import { WordsCard } from '../components/WordsCard';
import type { DateKey } from '../lib/dates';
import { formatDayHe } from '../lib/dates';
import { CHAPTER_IDS, PARTS } from '../lib/model';
import { computeToday, reviewOrder } from '../lib/pace';
import type { Message } from '../lib/supabase';
import { emptyRounds, fullDays, roundsDone, textsRead, wordsStreak } from '../lib/streaks';
import { addExtra, toggleReviewed, togglePart, toggleRound, toggleText, type ProgressState } from '../state/progress';

interface Props {
  state: ProgressState;
  today: DateKey;
  readOnly: boolean;
  mutate: (fn: (s: ProgressState) => ProgressState) => void;
  message?: Message;
}

export function TodayScreen({ state, today, readOnly, mutate, message }: Props) {
  const plan = computeToday({ today, parts: PARTS, done: state.done, extra: state.extra[today] ?? 0 });
  const rounds = state.words[today] ?? emptyRounds();
  const showDaily = plan.mode !== 'before';
  const showText = showDaily && !plan.saturday;

  return (
    <div className="screen">
      <p className="date-line">{formatDayHe(today)}</p>
      <PaceCard plan={plan} today={today} />
      <MessageCard message={message} />

      {showDaily && (
        <WordsCard
          rounds={rounds}
          streak={wordsStreak(state.words, today)}
          fullDays={fullDays(state.words)}
          readOnly={readOnly}
          onToggle={(i) => mutate((s) => toggleRound(s, today, i))}
        />
      )}

      {(plan.mode === 'study' || plan.mode === 'before') && (
        <MathCard
          plan={plan}
          done={state.done}
          readOnly={readOnly}
          onTogglePart={(key) => mutate((s) => togglePart(s, key, today))}
          onContinue={() => mutate((s) => addExtra(s, today))}
        />
      )}

      {plan.mode === 'review' && (
        <section className="card">
          <div className="card-head">
            <h2>חזרה</h2>
            <span className="counter">{roundsDone(rounds) >= 1 ? 'מילים ✓' : 'לא לשכוח מילים'}</span>
          </div>
          <ChapterList
            items={reviewOrder(CHAPTER_IDS, state.done)}
            done={state.done}
            reviewed={state.reviewed}
            readOnly={readOnly}
            onTogglePart={(key) => mutate((s) => togglePart(s, key, today))}
            onToggleReviewed={(id) => mutate((s) => toggleReviewed(s, id, today))}
          />
        </section>
      )}

      {showText && (
        <TextCard
          done={Boolean(state.texts[today])}
          total={textsRead(state.texts)}
          readOnly={readOnly}
          onToggle={() => mutate((s) => toggleText(s, today))}
        />
      )}
    </div>
  );
}
