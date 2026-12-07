import { useState } from 'react';
import { parsePlanInput, saveSession } from '../lib/session';

/** מסך ראשון כשאין plan (למשל באפליקציה שנפתחה ממסך הבית בלי הקישור) */
export function EntryScreen({ invalid }: { invalid?: boolean }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  function submit() {
    const parsed = parsePlanInput(value);
    if (!parsed) {
      setError(true);
      return;
    }
    saveSession(parsed.plan, parsed.role);
    window.location.search = `?plan=${parsed.plan}${parsed.role === 'partner' ? '&role=partner' : ''}`;
  }

  return (
    <div className="screen entry">
      <section className="card">
        <h1>{invalid ? 'הקישור לא מזוהה' : 'ברוכה הבאה'}</h1>
        <p className="hint">
          {invalid
            ? 'לא מצאתי תוכנית שמתאימה לקישור הזה. אפשר להדביק כאן את הקישור המלא שנשלח אלייך.'
            : 'כדי להתחיל, מדביקים כאן את הקישור האישי שנשלח אלייך.'}
        </p>
        <label className="field">
          <span className="sr-only">קישור</span>
          <input
            dir="ltr"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            value={value}
            placeholder="https://…?plan=…"
            onChange={(e) => {
              setValue(e.target.value);
              setError(false);
            }}
          />
        </label>
        {error && <p className="note note-err">זה לא נראה כמו קישור תקין.</p>}
        <button type="button" className="btn" onClick={submit} disabled={value.trim() === ''}>
          המשך
        </button>
      </section>
    </div>
  );
}
