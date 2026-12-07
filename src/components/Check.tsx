import type { ReactNode } from 'react';

function Tick() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface Props {
  checked: boolean;
  onChange?: () => void;
  label: ReactNode;
  sub?: ReactNode;
  disabled?: boolean;
}

/** שורה עם תיבת סימון גדולה לאגודל */
export function CheckRow({ checked, onChange, label, sub, disabled }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      className={`row${checked ? ' is-checked' : ''}`}
      onClick={onChange}
      disabled={disabled}
    >
      <span className="box">{checked && <Tick />}</span>
      <span className="row-text">
        <span className="row-label">{label}</span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
    </button>
  );
}

export { Tick };
