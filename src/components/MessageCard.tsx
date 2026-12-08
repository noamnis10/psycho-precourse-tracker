import { formatDateHe, todayKey } from '../lib/dates';
import type { Message } from '../lib/supabase';

/** הודעת עידוד: הדבר היחיד בכתב יד על גיליון מודפס */
export function MessageCard({ message }: { message: Message | undefined }) {
  if (!message) return null;
  return (
    <aside className="note" aria-label="הודעת עידוד">
      <p className="note-body">{message.body}</p>
      <p className="note-date num">{formatDateHe(todayKey(new Date(message.created_at)))}</p>
    </aside>
  );
}
