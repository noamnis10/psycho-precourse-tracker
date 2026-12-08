import { useMemo, useState } from 'react';
import { readSession } from './lib/session';
import { hasBackend } from './lib/supabase';
import { useToday } from './lib/useToday';
import { EncourageScreen } from './screens/Encourage';
import { EntryScreen } from './screens/Entry';
import { ProgressScreen } from './screens/Progress';
import { TodayScreen } from './screens/Today';
import { useMessages, useProgress, type SyncStatus } from './state/useProgress';

type Tab = 'today' | 'progress' | 'cheer';

const STATUS_TEXT: Record<SyncStatus, string> = {
  local: 'נשמר במכשיר בלבד',
  synced: 'מסונכרן ✓',
  syncing: 'מסנכרן…',
  offline: 'אין רשת. נשמר במכשיר ויסונכרן כשהרשת תחזור',
  invalid: 'הקישור לא תקין',
};

function Shell({ planId, partner }: { planId: string; partner: boolean }) {
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  const { state, status, mutate } = useProgress(planId, partner);
  const { messages, refresh } = useMessages(planId);

  const tabs = useMemo(
    () =>
      partner
        ? ([['today', 'היום'], ['progress', 'התקדמות'], ['cheer', 'עידוד']] as const)
        : ([['today', 'היום'], ['progress', 'התקדמות']] as const),
    [partner],
  );

  if (status === 'invalid') return <EntryScreen invalid />;

  return (
    <div className="app">
      {partner && <div className="banner">תצוגת קריאה בלבד</div>}
      <main>
        {tab === 'today' && (
          <TodayScreen state={state} today={today} readOnly={partner} mutate={mutate} message={messages[0]} />
        )}
        {tab === 'progress' && (
          <ProgressScreen state={state} today={today} readOnly={partner} planId={planId} mutate={mutate} />
        )}
        {tab === 'cheer' && partner && <EncourageScreen planId={planId} messages={messages} onSent={() => void refresh()} />}
        <p className={`sync sync-${status}`} role="status">
          <i className="sync-dot" aria-hidden="true" />
          {STATUS_TEXT[status]}
        </p>
      </main>
      <nav className="tabs" aria-label="ניווט">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'tab is-active' : 'tab'}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            <span className="tab-bubble" aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  const session = useMemo(() => readSession(), []);
  // עם שרת מוגדר חייבים plan. בלי שרת האפליקציה עובדת מקומית עם plan "local"
  const planId = session.plan ?? (hasBackend ? null : 'local');
  if (!planId) return <EntryScreen />;
  return <Shell planId={planId} partner={session.role === 'partner'} />;
}
