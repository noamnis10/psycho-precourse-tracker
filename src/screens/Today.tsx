import { ChapterList } from '../components/ChapterList';
import { MathCard } from '../components/MathCard';
import { withNums } from '../components/Num';
import { MessageCard } from '../components/MessageCard';
import { PaceCard } from '../components/PaceCard';
import { TextCard } from '../components/TextCard';
import { Sheet } from '../components/Sheet';
import { WordsCard } from '../components/WordsCard';
import type { DateKey } from '../lib/dates';
import { formatDateHe, formatDayHe, todayKey } from '../lib/dates';
import { CHAPTER_IDS, PARTS } from '../lib/model';
import { pickEncouragement } from '../lib/encouragement';
import { computeToday, lagAtStartOfDay, reviewOrder } from '../lib/pace';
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
  // עידוד: הודעה אישית שנשלחה היום מחליפה את העידוד היומי
  const personal = message && todayKey(new Date(message.created_at)) === today ? message : undefined;
  const daily = pickEncouragement({
    today,
    mode: plan.mode,
    saturday: plan.saturday,
    allDone: plan.allDone,
    lagAtStart: lagAtStartOfDay(today, PARTS, state.done),
  });
  const showDaily = plan.mode !== 'before';
  const showText = showDaily && !plan.saturday;

  return (
    <div className="screen">
      <p className="date-line">{withNums(formatDayHe(today))}</p>
      <PaceCard plan={plan} today={today} activity={state} />
      <MessageCard
        text={personal?.body ?? daily.text}
        personalDate={personal ? formatDateHe(todayKey(new Date(personal.created_at))) : undefined}
      />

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
        <Sheet title="חזרה" aside={roundsDone(rounds) >= 1 ? 'מילים ✓' : 'לא לשכוח מילים'}>
          <ChapterList
            items={reviewOrder(CHAPTER_IDS, state.done)}
            done={state.done}
            reviewed={state.reviewed}
            readOnly={readOnly}
            onTogglePart={(key) => mutate((s) => togglePart(s, key, today))}
            onToggleReviewed={(id) => mutate((s) => toggleReviewed(s, id, today))}
          />
        </Sheet>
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
