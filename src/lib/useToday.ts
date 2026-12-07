import { useEffect, useState } from 'react';
import { todayKey, type DateKey } from './dates';

/** "היום" לפי ירושלים. מתעדכן בחצות וכשחוזרים לאפליקציה */
export function useToday(): DateKey {
  const [today, setToday] = useState<DateKey>(() => todayKey());
  useEffect(() => {
    const tick = () => setToday(todayKey());
    const id = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}
