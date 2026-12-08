import type { ReactNode } from 'react';

interface Props {
  checked: boolean;
  onChange?: () => void;
  label: ReactNode;
  sub?: ReactNode;
  disabled?: boolean;
}

/** שורה עם עיגול למילוי (כמו בגיליון תשובות). כל השורה לחיצה. */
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
      <span className="bubble" aria-hidden="true" />
      <span className="row-text">
        <span className="row-label">{label}</span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
    </button>
  );
}
