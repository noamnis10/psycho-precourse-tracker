import { formatDateHe, todayKey } from '../lib/dates';
import type { Message } from '../lib/supabase';

export function MessageCard({ message }: { message: Message | undefined }) {
  if (!message) return null;
  return (
    <section className="card message">
      <p className="message-body">{message.body}</p>
      <p className="message-date">{formatDateHe(todayKey(new Date(message.created_at)))}</p>
    </section>
  );
}
