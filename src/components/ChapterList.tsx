import { CHAPTERS } from '../config/plan';
import { chapterTitle, partLabel, partSize, statusLabel } from '../lib/labels';
import type { ChapterStatus, DoneMap } from '../lib/pace';

interface Item {
  chapterId: number;
  status: ChapterStatus;
  /** false = אין חלק כזה בפרק (במקום עיגול מוצג קו) */
  hasPractice: boolean;
  hasStudy: boolean;
}

interface Props {
  items: Item[];
  done: DoneMap;
  onTogglePart?: (key: string) => void;
  /** ימי חזרה: עמודה נוספת "חזרתי" */
  reviewed?: Record<string, string>;
  onToggleReviewed?: (chapterId: number) => void;
}

function Cell({ on, label, onClick, disabled }: { on: boolean; label: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={`cell${on ? ' is-checked' : ''}`} onClick={onClick} disabled={disabled}>
      <span className="bubble" aria-hidden="true" />
    </button>
  );
}

/** "לימוד 17 · תרגול 18 עמ׳", או "לימוד 9 עמ׳ · בלי תרגול", או "בלי לימוד · תרגול 2 עמ׳" */
function sizesText(chapterId: number, hasStudy: boolean, hasPractice: boolean): string {
  const study = hasStudy ? partSize(chapterId, 'study')?.replace(' עמ׳', '') : null;
  const practice = hasPractice ? partSize(chapterId, 'practice')?.replace(' עמ׳', '') : null;
  const pieces = [
    study ? { text: `לימוד ${study}`, numeric: true } : { text: 'בלי לימוד', numeric: false },
    practice ? { text: `תרגול ${practice}`, numeric: true } : { text: 'בלי תרגול', numeric: false },
  ];
  const lastNumeric = pieces.map((x) => x.numeric).lastIndexOf(true);
  return pieces.map((x, i) => (i === lastNumeric ? `${x.text} עמ׳` : x.text)).join(' · ');
}

/** 22 הפרקים כשורות בגיליון תשובות: עיגול ללימוד, עיגול לתרגול (ובימי חזרה גם "חזרתי") */
export function ChapterList({ items, done, onTogglePart, reviewed, onToggleReviewed }: Props) {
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
        {items.map(({ chapterId, status, hasPractice, hasStudy }) => {
          const index = CHAPTERS.findIndex((c) => c.id === chapterId) + 1;
          const sizes = sizesText(chapterId, hasStudy, hasPractice);
          const title = chapterTitle(chapterId);
          return (
            <li key={chapterId} className={`answer-row status-${status}`}>
              <span className="ans-n num">{index}</span>
              <span className="ans-title">
                <span className="ans-name">{title}</span>
                <span className="row-sub">{statusLabel[status]}</span>
                <span className="row-sub">{sizes}</span>
              </span>
              {(['study', 'practice'] as const).map((kind) => {
                const key = `${chapterId}:${kind}`;
                if ((kind === 'practice' && !hasPractice) || (kind === 'study' && !hasStudy)) {
                  return (
                    <span key={key} className="cell cell-none" aria-hidden="true">
                      –
                    </span>
                  );
                }
                return (
                  <Cell key={key} on={done[key] !== undefined} label={`${partLabel(kind)} – ${title}`} onClick={() => onTogglePart?.(key)} />
                );
              })}
              {onToggleReviewed && (
                <Cell on={reviewed?.[String(chapterId)] !== undefined} label={`חזרתי – ${title}`} onClick={() => onToggleReviewed(chapterId)} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
