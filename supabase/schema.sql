-- סכמה ל-Supabase. מדביקים את כל הקובץ ב-SQL Editor ולוחצים Run (אפשר להריץ שוב, הוא בטוח לחזרה).
--
-- אבטחה: אין התחברות. הגישה היא דרך מזהה סודי ארוך (uuid) בכתובת.
-- ל-RLS אין policies, כלומר אף אחד לא יכול לקרוא או לכתוב ישירות בטבלה עם ה-anon key.
-- כל הגישה עוברת דרך שתי הפונקציות שבהמשך, ורק עם plan_id קיים.
-- כך אי אפשר לרשום את כל השורות, ואי אפשר ליצור plan חדש מהאתר.
-- הטבלה משמשת לגיבוי וסנכרון ההתקדמות שלה בין מכשירים.
--
-- יצירת plan (פעם אחת, ידנית, עם uuid אקראי משלך):
--   insert into public.plans (plan_id) values ('<uuid>');

create table if not exists public.plans (
  plan_id    uuid primary key,
  state      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

-- בלי policies. מוודאים שגם הרשאות הטבלה סגורות.
revoke all on public.plans from anon, authenticated;

-- ───────── פונקציות הגישה ─────────

-- מחזיר את מצב ההתקדמות, או null אם ה-plan לא קיים
create or replace function public.get_state(p_plan uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  select state into v from public.plans where plan_id = p_plan;
  if not found then
    return null;
  end if;
  return v;
end;
$$;

-- שומר מצב. מחזיר את זמן השמירה, או null אם ה-plan לא קיים
create or replace function public.save_state(p_plan uuid, p_state jsonb)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v timestamptz;
begin
  if jsonb_typeof(p_state) is distinct from 'object' then
    raise exception 'state must be a json object';
  end if;
  if pg_column_size(p_state) > 200000 then
    raise exception 'state too large';
  end if;
  update public.plans
     set state = p_state, updated_at = now()
   where plan_id = p_plan
  returning updated_at into v;
  return v;
end;
$$;

-- רק שתי הפונקציות האלה נגישות מהאתר
revoke all on function public.get_state(uuid)          from public;
revoke all on function public.save_state(uuid, jsonb)  from public;
grant execute on function public.get_state(uuid)       to anon, authenticated;
grant execute on function public.save_state(uuid, jsonb) to anon, authenticated;
