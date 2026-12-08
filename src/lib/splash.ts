/** כמה זמן מינימלי מסך הטעינה נשאר (מתחילת הפתיחה), כדי שהאנימציה תספיק להיראות גם כשהכול נטען מהר */
export const SPLASH_MIN_MS = 1200;
const FADE_MS = 400;

/** כמה זמן עוד להמתין לפני שמסך הטעינה מתחיל להיעלם. בדפדפן אוטומטי (בדיקות) אין המתנה. */
export function splashWait(elapsedMs: number, automated = false, min = SPLASH_MIN_MS): number {
  return automated ? 0 : Math.max(0, min - elapsedMs);
}

/** מעלים את מסך הטעינה בהדרגה. נקרא כשהאפליקציה הוצגה. */
export function hideSplash(): void {
  const el = document.getElementById('splash');
  if (!el) return;
  const wait = splashWait(performance.now(), navigator.webdriver === true);
  setTimeout(() => {
    el.classList.add('is-hiding');
    setTimeout(() => el.remove(), FADE_MS);
  }, wait);
}
