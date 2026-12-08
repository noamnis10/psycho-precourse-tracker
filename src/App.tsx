import { useState } from 'react';
import { LOCAL_PLAN, readSession } from './lib/session';
import { hasBackend } from './lib/supabase';
import { useToday } from './lib/useToday';
import { EntryScreen } from './screens/Entry';
import { ProgressScreen } from './screens/Progress';
import { TodayScreen } from './screens/Today';
import { useProgress, type SyncStatus } from './state/useProgress';

type Tab = 'today' | 'progress';

const TABS: readonly (readonly [Tab, string])[] = [
  ['today', 'היום'],
  ['progress', 'התקדמות'],
];

const STATUS_TEXT: Record<SyncStatus, string> = {
  local: 'נשמר במכשיר בלבד',
  synced: 'מסונכרן ✓',
  syncing: 'מסנכרן…',
  offline: 'אין רשת. נשמר במכשיר ויסונכרן כשהרשת תחזור',
  invalid: 'הקישור לא תקין',
};

function Shell({ planId }: { planId: string }) {
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  const { state, status, mutate } = useProgress(planId);

  if (status === 'invalid') return <EntryScreen invalid />;

  return (
    <div className="app">
      <main>
        {tab === 'today' && <TodayScreen state={state} today={today} mutate={mutate} />}
        {tab === 'progress' && <ProgressScreen state={state} today={today} planId={planId} mutate={mutate} />}
        <p className={`sync sync-${status}`} role="status">
          <i className="sync-dot" aria-hidden="true" />
          {STATUS_TEXT[status]}
        </p>
      </main>
      <nav className="tabs" aria-label="ניווט">
        {TABS.map(([id, label]) => (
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
  const plan = readSession();
  // עם שרת מוגדר חייבים plan. בלי שרת האפליקציה עובדת מקומית, וגם עם plan אם נפתח קישור אישי
  const planId = plan ?? (hasBackend ? null : LOCAL_PLAN);
  if (!planId) return <EntryScreen />;
  return <Shell planId={planId} />;
}
