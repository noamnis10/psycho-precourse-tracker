import { CheckRow } from './Check';
import { chapterTitle, partLabel, partSize } from '../lib/labels';
import type { DoneMap, TodayPlan } from '../lib/pace';
import type { Part } from '../lib/weights';

/** "חזקות – לימוד + תרגול · שורשים – לימוד" */
function summarize(parts: Part[]): string {
  const groups: { id: number; kinds: string[] }[] = [];
  for (const p of parts) {
    const last = groups[groups.length - 1];
    if (last && last.id === p.chapterId) last.kinds.push(partLabel(p.kind));
    else groups.push({ id: p.chapterId, kinds: [partLabel(p.kind)] });
  }
  return groups.map((g) => `${chapterTitle(g.id)} – ${g.kinds.join(' + ')}`).join(' · ');
}

interface Props {
  plan: TodayPlan;
  done: DoneMap;
  onTogglePart?: (key: string) => void;
  onContinue?: () => void;
  readOnly?: boolean;
}

export function MathCard({ plan, done, onTogglePart, onContinue, readOnly }: Props) {
  if (plan.allDone || plan.saturday || plan.listParts.length === 0) return null;
  const preview = plan.mode === 'before';
  return (
    <section className="card">
      <div className="card-head">
        <h2>מתמטיקה</h2>
        {plan.targetComplete && <span className="counter good">יעד היום הושלם ✓</span>}
      </div>
      <p className="today-goal">
        <span className="hint">היום:</span> {summarize(plan.targetParts)}
      </p>
      <div className="rows">
        {plan.listParts.map((p) => (
          <CheckRow
            key={p.key}
            checked={done[p.key] !== undefined}
            onChange={() => onTogglePart?.(p.key)}
            disabled={readOnly || preview}
            label={`${chapterTitle(p.chapterId)} – ${partLabel(p.kind)}`}
            sub={partSize(p.chapterId, p.kind)}
          />
        ))}
      </div>
      {plan.canContinue && !readOnly && (
        <button type="button" className="btn btn-ghost" onClick={onContinue}>
          רוצה להמשיך?
        </button>
      )}
    </section>
  );
}
