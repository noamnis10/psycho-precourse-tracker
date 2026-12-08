import { CheckRow } from './Check';
import { Sheet } from './Sheet';

interface Props {
  done: boolean;
  total: number;
  onToggle?: () => void;
  readOnly?: boolean;
}

export function TextCard({ done, total, onToggle, readOnly }: Props) {
  return (
    <Sheet title="טקסט בעברית" aside={<><span className="num">{total}</span> עד עכשיו</>}>
      <CheckRow checked={done} onChange={onToggle} disabled={readOnly} label="קראתי טקסט היום" sub="אפשר לדלג, זה לא נחשב פיגור" />
    </Sheet>
  );
}
