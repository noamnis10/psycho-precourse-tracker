import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { normalizeState, type ProgressState } from '../state/progress';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null כשאין הגדרות Supabase: האפליקציה עובדת אז במצב מקומי בלבד */
export const supabase: SupabaseClient | null =
  url && anon ? createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export const hasBackend = supabase !== null;

export interface Message {
  id: number;
  body: string;
  created_at: string;
}

/** מחזיר null אם ה-plan לא קיים (קישור לא תקין) */
export async function fetchState(planId: string): Promise<ProgressState | null> {
  if (!supabase) throw new Error('no backend');
  const { data, error } = await supabase.rpc('get_state', { p_plan: planId });
  if (error) throw error;
  return data === null || data === undefined ? null : normalizeState(data);
}

/** מחזיר false אם ה-plan לא קיים */
export async function pushState(planId: string, state: ProgressState): Promise<boolean> {
  if (!supabase) throw new Error('no backend');
  const { data, error } = await supabase.rpc('save_state', { p_plan: planId, p_state: state });
  if (error) throw error;
  return data !== null && data !== undefined;
}

export async function fetchMessages(planId: string): Promise<Message[]> {
  if (!supabase) throw new Error('no backend');
  const { data, error } = await supabase.rpc('list_messages', { p_plan: planId });
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function postMessage(planId: string, body: string): Promise<void> {
  if (!supabase) throw new Error('no backend');
  const { error } = await supabase.rpc('send_message', { p_plan: planId, p_body: body });
  if (error) throw error;
}
