interface Props {
  text: string;
  /** אם זו הודעה אישית שנשלחה היום: התאריך שלה. בלעדיו זה העידוד היומי */
  personalDate?: string;
}

/** העידוד של היום: הדבר היחיד בכתב יד על גיליון מודפס */
export function MessageCard({ text, personalDate }: Props) {
  return (
    <aside className="note" aria-label={personalDate ? 'הודעה אישית' : 'עידוד היום'}>
      <p className="note-body">{text}</p>
      {personalDate && <p className="note-date">הודעה אישית · <span className="num">{personalDate}</span></p>}
    </aside>
  );
}
