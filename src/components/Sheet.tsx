import type { ReactNode } from 'react';

interface Props {
  title: string;
  /** מה שמוצג בצד הנגדי של הכותרת: מונה, חותמת */
  aside?: ReactNode;
  children: ReactNode;
}

/** בלוק בטופס: לשונית כותרת בדיו וגוף על נייר לבן */
export function Sheet({ title, aside, children }: Props) {
  return (
    <section className="sheet">
      <header className="sheet-head">
        <h2 className="sheet-tab">{title}</h2>
        {aside && <span className="sheet-aside">{aside}</span>}
      </header>
      <div className="sheet-body">{children}</div>
    </section>
  );
}
