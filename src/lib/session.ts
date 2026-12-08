/**
 * זיהוי התוכנית מהכתובת (`?plan=<uuid>`), עם גיבוי ב-localStorage.
 * באייפון, Safari והאפליקציה במסך הבית לא חולקים אחסון, ולכן מסך הכניסה מאפשר להדביק קישור.
 */

/** מזהה התוכנית כשאין שרת מחובר ואין קישור אישי: הכול נשמר במכשיר בלבד */
export const LOCAL_PLAN = 'local';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLAN_KEY = 'psy:plan';

export const isUuid = (s: string): boolean => UUID_RE.test(s.trim());

/** מקבל קישור מלא או uuid חשוף ומחזיר את ה-plan, או null */
export function parsePlanInput(input: string): string | null {
  const text = input.trim();
  if (isUuid(text)) return text.toLowerCase();
  try {
    const plan = new URL(text).searchParams.get('plan') ?? '';
    return isUuid(plan) ? plan.toLowerCase() : null;
  } catch {
    return null;
  }
}

export function readSession(search: string = window.location.search): string | null {
  localStorage.removeItem('psy:role'); // שארית מגרסה ישנה
  const fromUrl = new URLSearchParams(search).get('plan');
  if (fromUrl && isUuid(fromUrl)) {
    saveSession(fromUrl.toLowerCase());
    return fromUrl.toLowerCase();
  }
  const stored = localStorage.getItem(PLAN_KEY);
  return stored && isUuid(stored) ? stored : null;
}

export function saveSession(plan: string): void {
  localStorage.setItem(PLAN_KEY, plan);
}
