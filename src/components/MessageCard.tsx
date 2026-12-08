/** העידוד של היום: הדבר היחיד בכתב יד על גיליון מודפס */
export function MessageCard({ text }: { text: string }) {
  return (
    <aside className="note" aria-label="עידוד היום">
      <p className="note-body">{text}</p>
    </aside>
  );
}
