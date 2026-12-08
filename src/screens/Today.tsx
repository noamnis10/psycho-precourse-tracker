import { ChapterList } from '../components/ChapterList';
import { MathCard } from '../components/MathCard';
import { withNums } from '../components/Num';
import { MessageCard } from '../components/MessageCard';
import { MyNote } from '../components/MyNote';
import { PaceCard } from '../components/PaceCard';
import { TextCard } from '../components/TextCard';
import { Sheet } from '../components/Sheet';
import { WordsCard } from '../components/WordsCard';
import type { DateKey } from '../lib/dates';
import { formatDayHe } from '../lib/dates';
import { hasPractice, hasStudy, PARTS } from '../lib/model';
import { pickEncouragement } from '../lib/encouragement';
import { computeToday, lagAtStartOfDay, reviewOrder } from '../lib/pace';
import { emptyRounds, fullDays, roundsDone, textsRead, wordsStreak } from '../lib/streaks';
import { resolveWordTimes } from '../lib/wordTimes';
import { addExtra, setWordTimes, toggleReviewed, togglePart, toggleRound, toggleText, type ProgressState } from '../state/progress';

interface Props {
  state: ProgressState;
  today: DateKey;
  mutate: (fn: (s: ProgressState) => ProgressState) => void;
}

export function TodayScreen({ state, today, mutate }: Props) {
  const plan = computeToday({ today, parts: PARTS, done: state.done, extra: state.extra[today] ?? 0 });
  const rounds = state.words[today] ?? emptyRounds();
  // עידוד יומי: הודעה חדשה בכל יום, מותאמת לסוג היום ולמצב (הפער נמדד בתחילת היום, כך שההודעה לא מתחלפת באמצע)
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
      <MessageCard text={daily.text} />

      {showDaily && (
        <WordsCard
          rounds={rounds}
          times={resolveWordTimes(state.wordTimes)}
          isDefaultTimes={!state.wordTimes}
          onChangeTimes={(times) => mutate((s) => setWordTimes(s, times))}
          streak={wordsStreak(state.words, today)}
          fullDays={fullDays(state.words)}
          onToggle={(i) => mutate((s) => toggleRound(s, today, i))}
        />
      )}

      {(plan.mode === 'study' || plan.mode === 'before') && (
        <MathCard
          plan={plan}
          done={state.done}
          onTogglePart={(key) => mutate((s) => togglePart(s, key, today))}
          onContinue={() => mutate((s) => addExtra(s, today))}
        />
      )}

      {(plan.mode === 'review' || (plan.mode === 'study' && plan.allDone)) && (
        <Sheet title="חזרה" aside={roundsDone(rounds) >= 1 ? 'מילים ✓' : 'לא לשכוח מילים'}>
          <ChapterList
            items={reviewOrder(PARTS, state.done).map((i) => ({ ...i, hasPractice: hasPractice(i.chapterId), hasStudy: hasStudy(i.chapterId) }))}
            done={state.done}
            reviewed={state.reviewed}
            onTogglePart={(key) => mutate((s) => togglePart(s, key, today))}
            onToggleReviewed={(id) => mutate((s) => toggleReviewed(s, id, today))}
          />
        </Sheet>
      )}

      {showText && (
        <TextCard
          done={Boolean(state.texts[today])}
          total={textsRead(state.texts)}
          onToggle={() => mutate((s) => toggleText(s, today))}
        />
      )}

      <MyNote today={today} />
    </div>
  );
}
