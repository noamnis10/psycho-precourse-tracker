import type { ReactNode } from 'react';

/**
 * עוטף רצפי ספרות בגופן המספרים (Plex Mono). נדרש כי הספרות של גופן הכותרות (Karantina) מעוותות.
 * "3 ימים מאחור" ← 3 בגופן מספרים והשאר בגופן הכותרת.
 */
export function withNums(text: string): ReactNode[] {
  return text.split(/(\d[\d.:/]*)/).map((part, i) =>
    /^\d/.test(part) ? (
      <span key={i} className="num">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
