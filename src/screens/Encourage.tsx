import { useState } from 'react';
import { formatDateHe, todayKey } from '../lib/dates';
import { postMessage, hasBackend, type Message } from '../lib/supabase';

interface Props {
  planId: string;
  messages: Message[];
  onSent: () => void;
}

const MAX = 500;

export function EncourageScreen({ planId, messages, onSent }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function send() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setNote(null);
    try {
      await postMessage(planId, body);
      setText('');
      setNote({ ok: true, text: 'נשלח ✓ ההודעה תופיע אצלה במסך "היום".' });
      onSent();
    } catch {
      setNote({ ok: false, text: 'לא הצלחתי לשלוח. בודקים רשת ומנסים שוב.' });
    } finally {
      setBusy(false);
    }
  }

  if (!hasBackend) {
    return (
      <div className="screen">
        <section className="card">
          <h2>שליחת עידוד</h2>
          <p className="hint">האתר עדיין לא מחובר לשרת, ולכן אי אפשר לשלוח הודעות.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="screen">
      <section className="card">
        <h2>שליחת עידוד</h2>
        <label className="field">
          <span className="sr-only">הודעה</span>
          <textarea
            value={text}
            maxLength={MAX}
            rows={4}
            placeholder="כמה מילים טובות…"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <button type="button" className="btn" onClick={() => void send()} disabled={busy || text.trim() === ''}>
          {busy ? 'שולח…' : 'שלח עידוד'}
        </button>
        {note && (
          <p className={note.ok ? 'note note-ok' : 'note note-err'} role="status">
            {note.text}
          </p>
        )}
      </section>

      {messages.length > 0 && (
        <section className="card">
          <h2>הודעות אחרונות</h2>
          <ul className="sent">
            {messages.map((m) => (
              <li key={m.id}>
                <p>{m.body}</p>
                <span className="hint">{formatDateHe(todayKey(new Date(m.created_at)))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
