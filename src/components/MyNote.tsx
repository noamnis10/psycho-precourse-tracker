import { useState } from 'react';
import type { DateKey } from '../lib/dates';
import { formatDateHe } from '../lib/dates';
import {
  NOTE_MAX,
  archivedNotes,
  currentNote,
  deleteArchivedNote,
  promptFor,
  setCurrentNote,
  setNoteMode,
  useNotes,
  type NoteMode,
} from '../state/notes';
import { Sheet } from './Sheet';

const MODES: { id: NoteMode; label: string; hint: string }[] = [
  { id: 'pinned', label: 'נשאר עד שאשנה', hint: 'אותו פתק מופיע כל יום' },
  { id: 'daily', label: 'מתחיל נקי כל יום', hint: 'הפתק של אתמול עובר לארכיון' },
];

/**
 * "הפתק שלי": מה שהיא כותבת לעצמה. פרטי לגמרי: נשמר רק בטלפון, לא מסונכרן ואין ייצוא.
 * מצב קבוע (ברירת מחדל) או לוח נקי כל יום עם ארכיון. ראו docs/MY-NOTE.md
 */
export function MyNote({ today }: { today: DateKey }) {
  const { notes, update } = useNotes();
  const [editing, setEditing] = useState(false);
  const [options, setOptions] = useState(false);
  const text = currentNote(notes, today);
  const archive = archivedNotes(notes, today);

  return (
    <Sheet title="הפתק שלי" aside={<span className="private">נשמר רק בטלפון שלך</span>}>
      {editing ? (
        <div className="mynote-edit">
          <label className="field">
            <span className="sr-only">הפתק שלי</span>
            <textarea
              autoFocus
              rows={3}
              maxLength={NOTE_MAX}
              value={text}
              placeholder={promptFor(today)}
              onChange={(e) => update((n) => setCurrentNote(n, today, e.target.value))}
            />
          </label>
          <div className="mynote-row">
            <span className="hint num">
              {text.length}/{NOTE_MAX}
            </span>
            <button type="button" className="btn" onClick={() => setEditing(false)}>
              סיום
            </button>
          </div>
        </div>
      ) : text ? (
        <>
          <p className="mynote-text">{text}</p>
          <button type="button" className="link-btn" onClick={() => setEditing(true)}>
            עריכה
          </button>
        </>
      ) : (
        <button type="button" className="mynote-empty" onClick={() => setEditing(true)}>
          {promptFor(today)}
        </button>
      )}

      <button type="button" className="link-btn" aria-expanded={options} onClick={() => setOptions((o) => !o)}>
        {options ? 'סגירת האפשרויות' : 'אפשרויות'}
      </button>

      {options && (
        <div className="mynote-options">
          <fieldset className="modes">
            <legend className="sr-only">איך הפתק מתנהג</legend>
            {MODES.map((m) => (
              <label key={m.id} className={`mode${notes.mode === m.id ? ' is-checked' : ''}`}>
                <input type="radio" name="note-mode" checked={notes.mode === m.id} onChange={() => update((n) => setNoteMode(n, m.id))} />
                <span className="bubble" aria-hidden="true" />
                <span className="row-text">
                  <span className="row-label">{m.label}</span>
                  <span className="row-sub">{m.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {archive.length > 0 && (
            <div className="archive">
              <h3 className="archive-title">הפתקים הקודמים</h3>
              <ul>
                {archive.map((a) => (
                  <li key={a.date}>
                    <span className="hint num">{formatDateHe(a.date)}</span>
                    <p className="mynote-text">{a.text}</p>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        if (window.confirm('למחוק את הפתק הזה? אי אפשר לשחזר.')) update((n) => deleteArchivedNote(n, a.date));
                      }}
                    >
                      מחיקה
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
