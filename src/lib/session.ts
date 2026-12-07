/** זיהוי ה-plan והתפקיד מהכתובת, עם גיבוי ב-localStorage (אפליקציה במסך הבית של אייפון לא חולקת אחסון עם Safari) */
export type Role = 'owner' | 'partner';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLAN_KEY = 'psy:plan';
const ROLE_KEY = 'psy:role';

export const isUuid = (s: string): boolean => UUID_RE.test(s.trim());

/** מקבל קישור מלא או uuid חשוף ומחזיר { plan, role } או null */
export function parsePlanInput(input: string): { plan: string; role: Role } | null {
  const text = input.trim();
  if (isUuid(text)) return { plan: text.toLowerCase(), role: 'owner' };
  try {
    const u = new URL(text);
    const plan = u.searchParams.get('plan') ?? '';
    if (!isUuid(plan)) return null;
    return { plan: plan.toLowerCase(), role: u.searchParams.get('role') === 'partner' ? 'partner' : 'owner' };
  } catch {
    return null;
  }
}

export function readSession(search: string = window.location.search): { plan: string | null; role: Role } {
  const q = new URLSearchParams(search);
  const fromUrl = q.get('plan');
  if (fromUrl && isUuid(fromUrl)) {
    const role: Role = q.get('role') === 'partner' ? 'partner' : 'owner';
    saveSession(fromUrl.toLowerCase(), role);
    return { plan: fromUrl.toLowerCase(), role };
  }
  const stored = localStorage.getItem(PLAN_KEY);
  const storedRole = localStorage.getItem(ROLE_KEY) === 'partner' ? 'partner' : 'owner';
  return { plan: stored && isUuid(stored) ? stored : null, role: storedRole };
}

export function saveSession(plan: string, role: Role): void {
  localStorage.setItem(PLAN_KEY, plan);
  localStorage.setItem(ROLE_KEY, role);
}

export function clearSession(): void {
  localStorage.removeItem(PLAN_KEY);
  localStorage.removeItem(ROLE_KEY);
}
