import { useCallback, useEffect, useRef, useState } from 'react';
import { LOCAL_PLAN } from '../lib/session';
import { fetchState, hasBackend, pushState } from '../lib/supabase';
import { emptyState, normalizeState, type ProgressState } from './progress';

/** local = אין שרת מוגדר · synced = מסונכרן · syncing = בדרך · offline = שמור במכשיר, ממתין לרשת · invalid = ה-plan לא קיים */
export type SyncStatus = 'local' | 'synced' | 'syncing' | 'offline' | 'invalid';

const POLL_MS = 30_000;
const PUSH_DEBOUNCE_MS = 500;

function loadLocal(key: string): ProgressState {
  try {
    const raw = localStorage.getItem(key);
    return raw ? normalizeState(JSON.parse(raw)) : emptyState();
  } catch {
    return emptyState();
  }
}

/**
 * טעינה ראשונית. אם התחילה להשתמש בלי קישור אישי (מצב מקומי) ואחר כך נפתח קישור עם plan,
 * ההתקדמות המקומית עוברת אל ה-plan ומסומנת לשליחה לשרת, כך שאף יום לא הולך לאיבוד.
 */
function loadInitial(planId: string): ProgressState {
  const key = `psy:state:${planId}`;
  if (localStorage.getItem(key) !== null) return loadLocal(key);
  if (planId !== LOCAL_PLAN && localStorage.getItem(`psy:state:${LOCAL_PLAN}`) !== null) {
    const migrated = loadLocal(`psy:state:${LOCAL_PLAN}`);
    localStorage.setItem(key, JSON.stringify(migrated));
    localStorage.setItem(`psy:dirty:${planId}`, '1');
    return migrated;
  }
  return emptyState();
}

/**
 * מצב ההתקדמות: localStorage הוא המקור המיידי (עובד בלי רשת),
 * ו-Supabase הוא עותק גיבוי ומשותף בין מכשירים. כותבת אחת בלבד, לכן "הכותב האחרון מנצח":
 * שינויים מקומיים שלא נשלחו (dirty) נדחפים לשרת כשיש רשת, אחרת מתקבל המצב העדכני מהשרת.
 */
export function useProgress(planId: string) {
  const stateKey = `psy:state:${planId}`;
  const dirtyKey = `psy:dirty:${planId}`;

  const [state, setState] = useState<ProgressState>(() => loadInitial(planId));
  const [status, setStatus] = useState<SyncStatus>(hasBackend ? 'syncing' : 'local');
  const stateRef = useRef(state);
  const inFlight = useRef(false);
  const rerun = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const adopt = useCallback(
    (next: ProgressState) => {
      stateRef.current = next;
      setState(next);
      localStorage.setItem(stateKey, JSON.stringify(next));
    },
    [stateKey],
  );

  const sync = useCallback(async () => {
    if (!hasBackend) return;
    if (!navigator.onLine) {
      setStatus('offline');
      return;
    }
    if (inFlight.current) {
      rerun.current = true;
      return;
    }
    inFlight.current = true;
    try {
      setStatus('syncing');
      if (localStorage.getItem(dirtyKey) === '1') {
        const sent = stateRef.current;
        const ok = await pushState(planId, sent);
        if (!ok) {
          setStatus('invalid');
          return;
        }
        if (stateRef.current.updatedAt === sent.updatedAt) localStorage.removeItem(dirtyKey);
        else rerun.current = true; // השתנה תוך כדי שליחה
        setStatus('synced');
      } else {
        const remote = await fetchState(planId);
        if (remote === null) {
          setStatus('invalid');
          return;
        }
        if (remote.updatedAt > stateRef.current.updatedAt) adopt(remote);
        else if (remote.updatedAt < stateRef.current.updatedAt) await pushState(planId, stateRef.current);
        setStatus('synced');
      }
    } catch {
      setStatus('offline');
    } finally {
      inFlight.current = false;
      if (rerun.current) {
        rerun.current = false;
        void sync();
      }
    }
  }, [adopt, dirtyKey, planId]);

  const mutate = useCallback(
    (fn: (s: ProgressState) => ProgressState) => {
      adopt(fn(stateRef.current));
      localStorage.setItem(dirtyKey, '1');
      if (hasBackend) {
        clearTimeout(pushTimer.current);
        pushTimer.current = setTimeout(() => void sync(), PUSH_DEBOUNCE_MS);
      }
    },
    [adopt, dirtyKey, sync],
  );

  useEffect(() => {
    if (!hasBackend) return;
    void sync();
    const poll = setInterval(() => void sync(), POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void sync();
    const onOnline = () => void sync();
    const onOffline = () => setStatus('offline');
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      clearInterval(poll);
      clearTimeout(pushTimer.current);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [sync]);

  return { state, status, mutate };
}
