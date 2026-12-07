import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMessages, fetchState, hasBackend, pushState, type Message } from '../lib/supabase';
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
 * מצב ההתקדמות: localStorage הוא המקור המיידי (עובד בלי רשת),
 * ו-Supabase הוא העותק המשותף. כותבת אחת בלבד, לכן "הכותב האחרון מנצח":
 * שינויים מקומיים שלא נשלחו (dirty) נדחפים לשרת כשיש רשת, אחרת מתקבל המצב העדכני מהשרת.
 * במצב קריאה בלבד (בן הזוג) רק מושכים מהשרת.
 */
export function useProgress(planId: string, readOnly: boolean) {
  const stateKey = `psy:state:${planId}`;
  const dirtyKey = `psy:dirty:${planId}`;

  const [state, setState] = useState<ProgressState>(() => loadLocal(stateKey));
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
      const dirty = !readOnly && localStorage.getItem(dirtyKey) === '1';
      if (dirty) {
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
        else if (!readOnly && remote.updatedAt < stateRef.current.updatedAt) {
          await pushState(planId, stateRef.current);
        }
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
  }, [adopt, dirtyKey, planId, readOnly]);

  const mutate = useCallback(
    (fn: (s: ProgressState) => ProgressState) => {
      if (readOnly) return;
      adopt(fn(stateRef.current));
      localStorage.setItem(dirtyKey, '1');
      if (hasBackend) {
        clearTimeout(pushTimer.current);
        pushTimer.current = setTimeout(() => void sync(), PUSH_DEBOUNCE_MS);
      }
    },
    [adopt, dirtyKey, readOnly, sync],
  );

  useEffect(() => {
    if (!hasBackend) return;
    void sync();
    const poll = setInterval(() => void sync(), POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void sync();
    const onOnline = () => void sync();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', () => setStatus('offline'));
    return () => {
      clearInterval(poll);
      clearTimeout(pushTimer.current);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [sync]);

  return { state, status, mutate };
}

/** הודעת העידוד האחרונה (נמשכת מהשרת באותו קצב) */
export function useMessages(planId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const refresh = useCallback(async () => {
    if (!hasBackend || !navigator.onLine) return;
    try {
      setMessages(await fetchMessages(planId));
    } catch {
      /* נשארים עם מה שיש */
    }
  }, [planId]);

  useEffect(() => {
    void refresh();
    const poll = setInterval(() => void refresh(), POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  return { messages, refresh };
}
