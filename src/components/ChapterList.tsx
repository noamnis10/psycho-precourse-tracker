import { CHAPTERS } from '../config/plan';
import { chapterTitle, partLabel, partSize, statusLabel } from '../lib/labels';
import type { ChapterStatus, DoneMap } from '../lib/pace';

interface Item {
  chapterId: number;
  status: ChapterStatus;
}

interface Props {
  items: Item[];
  done: DoneMap;
  onTogglePart?: (key: string) => void;
  /** ימי חזרה: עמודה נוספת "חזרתי" */
  reviewed?: Record<string, string>;
  onToggleReviewed?: (chapterId: number) => void;
  readOnly?: boolean;
}

function Cell({ on, label, onClick, disabled }: { on: boolean; label: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={`cell${on ? ' is-checked' : ''}`} onClick={onClick} disabled={disabled}>
      <span className="bubble" aria-hidden="true" />
    </button>
  );
}

/** 22 הפרקים כשורות בגיליון תשובות: עיגול ללימוד, עיגול לתרגול (ובימי חזרה גם "חזרתי") */
export function ChapterList({ items, done, onTogglePart, reviewed, onToggleReviewed, readOnly }: Props) {
  const withReview = Boolean(onToggleReviewed);
  return (
    <div className={`answers${withReview ? ' with-review' : ''}`}>
      <div className="answers-head" aria-hidden="true">
        <span />
        <span>פרק</span>
        <span>לימוד</span>
        <span>תרגול</span>
        {withReview && <span>חזרתי</span>}
      </div>
      <ul>
        {items.map(({ chapterId, status }) => {
          const index = CHAPTERS.findIndex((c) => c.id === chapterId) + 1;
          const sizes = [partSize(chapterId, 'study'), partSize(chapterId, 'practice')].filter(Boolean).join(' · ');
          const title = chapterTitle(chapterId);
          return (
            <li key={chapterId} className={`answer-row status-${status}`}>
              <span className="ans-n num">{index}</span>
              <span className="ans-title">
                <span className="ans-name">{title}</span>
                <span className="row-sub">{[statusLabel[status], sizes].filter(Boolean).join(' · ')}</span>
              </span>
              {(['study', 'practice'] as const).map((kind) => {
                const key = `${chapterId}:${kind}`;
                return (
                  <Cell key={key} on={done[key] !== undefined} label={`${partLabel(kind)} – ${title}`} onClick={() => onTogglePart?.(key)} disabled={readOnly} />
                );
              })}
              {onToggleReviewed && (
                <Cell on={reviewed?.[String(chapterId)] !== undefined} label={`חזרתי – ${title}`} onClick={() => onToggleReviewed(chapterId)} disabled={readOnly} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
