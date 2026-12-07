import { CheckRow } from './Check';

interface Props {
  done: boolean;
  total: number;
  onToggle?: () => void;
  readOnly?: boolean;
}

export function TextCard({ done, total, onToggle, readOnly }: Props) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>טקסט בעברית</h2>
        <span className="counter">{total} עד עכשיו</span>
      </div>
      <CheckRow checked={done} onChange={onToggle} disabled={readOnly} label="קראתי טקסט היום" sub="אפשר לדלג, זה לא נחשב פיגור" />
    </section>
  );
}
