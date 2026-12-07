import { CHAPTERS } from '../config/plan';
import { chapterTitle, partLabel, partSize, statusLabel } from '../lib/labels';
import type { ChapterStatus, DoneMap } from '../lib/pace';
import { Tick } from './Check';

interface Item {
  chapterId: number;
  status: ChapterStatus;
}

interface Props {
  items: Item[];
  done: DoneMap;
  onTogglePart?: (key: string) => void;
  /** ימי חזרה: סימון "חזרתי" לכל פרק */
  reviewed?: Record<string, string>;
  onToggleReviewed?: (chapterId: number) => void;
  readOnly?: boolean;
}

function Toggle({ on, label, onClick, disabled }: { on: boolean; label: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      className={`toggle${on ? ' is-checked' : ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      {on && <Tick />}
      <span>{label}</span>
    </button>
  );
}

export function ChapterList({ items, done, onTogglePart, reviewed, onToggleReviewed, readOnly }: Props) {
  return (
    <ul className="chapters">
      {items.map(({ chapterId, status }) => {
        const index = CHAPTERS.findIndex((c) => c.id === chapterId) + 1;
        return (
          <li key={chapterId} className={`chapter status-${status}`}>
            <div className="chapter-head">
              <span className="chapter-num">{index}</span>
              <span className="chapter-title">{chapterTitle(chapterId)}</span>
              <span className={`status status-${status}`}>{statusLabel[status]}</span>
            </div>
            <div className="chapter-actions">
              {(['study', 'practice'] as const).map((kind) => {
                const key = `${chapterId}:${kind}`;
                const size = partSize(chapterId, kind);
                return (
                  <Toggle
                    key={key}
                    on={done[key] !== undefined}
                    label={size ? `${partLabel(kind)} · ${size}` : partLabel(kind)}
                    onClick={() => onTogglePart?.(key)}
                    disabled={readOnly}
                  />
                );
              })}
              {onToggleReviewed && (
                <Toggle
                  on={reviewed?.[String(chapterId)] !== undefined}
                  label="חזרתי"
                  onClick={() => onToggleReviewed(chapterId)}
                  disabled={readOnly}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
