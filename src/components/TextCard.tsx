import { CheckRow } from './Check';
import { Sheet } from './Sheet';

interface Props {
  done: boolean;
  total: number;
  onToggle?: () => void;
}

export function TextCard({ done, total, onToggle }: Props) {
  return (
    <Sheet title="טקסט בעברית" aside={<><span className="num">{total}</span> עד עכשיו</>}>
      <CheckRow checked={done} onChange={onToggle} label="קראתי טקסט היום" sub="אפשר לדלג, זה לא נחשב פיגור" />
    </Sheet>
  );
}
