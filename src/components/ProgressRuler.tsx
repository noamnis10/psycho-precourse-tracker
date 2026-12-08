import { CHAPTER_IDS, PARTS } from '../lib/model';
import type { DoneMap } from '../lib/pace';

/** סרגל: 22 פרקים, כל אחד בשני חלקים (לימוד | תרגול), ברוחב יחסי למשקל. */
export function ProgressRuler({ done }: { done: DoneMap }) {
  return (
    <div className="ruler" aria-hidden="true">
      {CHAPTER_IDS.map((id) => {
        const parts = PARTS.filter((p) => p.chapterId === id);
        return (
          <span key={id} className="ruler-chapter" style={{ flexGrow: parts.reduce((s, p) => s + p.weight, 0) }}>
            {parts.map((p) => (
              <i key={p.key} className={done[p.key] !== undefined ? 'is-done' : ''} style={{ flexGrow: p.weight }} />
            ))}
          </span>
        );
      })}
    </div>
  );
}
