-- סכמה ל-Supabase. מדביקים את כל הקובץ ב-SQL Editor ולוחצים Run (אפשר להריץ שוב, הוא בטוח לחזרה).
--
-- אבטחה: אין התחברות. הגישה היא דרך מזהה סודי ארוך (uuid) בכתובת.
-- ל-RLS אין policies, כלומר אף אחד לא יכול לקרוא או לכתוב ישירות בטבלאות עם ה-anon key.
-- כל הגישה עוברת דרך ארבע הפונקציות שבהמשך, ורק עם plan_id קיים.
-- כך אי אפשר לרשום את כל השורות, ואי אפשר ליצור plan חדש מהאתר.
--
-- יצירת plan (פעם אחת, ידנית, עם uuid אקראי משלך):
--   insert into public.plans (plan_id) values ('<uuid>');

create table if not exists public.plans (
  plan_id    uuid primary key,
  state      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  plan_id    uuid not null references public.plans (plan_id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists messages_plan_idx on public.messages (plan_id, id desc);

alter table public.plans    enable row level security;
alter table public.messages enable row level security;

-- בלי policies. מוודאים שגם הרשאות הטבלה סגורות.
revoke all on public.plans, public.messages from anon, authenticated;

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

-- 5 ההודעות האחרונות, החדשה ראשונה
create or replace function public.list_messages(p_plan uuid)
returns table (id bigint, body text, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.body, m.created_at
    from public.messages m
   where m.plan_id = p_plan
   order by m.id desc
   limit 5;
$$;

-- שולח הודעת עידוד, רק ל-plan קיים
create or replace function public.send_message(p_plan uuid, p_body text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_body text := left(btrim(coalesce(p_body, '')), 500);
  v_id   bigint;
begin
  if v_body = '' then
    raise exception 'empty message';
  end if;
  insert into public.messages (plan_id, body)
  select p_plan, v_body
   where exists (select 1 from public.plans where plan_id = p_plan)
  returning id into v_id;
  if v_id is null then
    raise exception 'plan not found';
  end if;
  return v_id;
end;
$$;

-- רק ארבע הפונקציות האלה נגישות מהאתר
revoke all on function public.get_state(uuid)               from public;
revoke all on function public.save_state(uuid, jsonb)       from public;
revoke all on function public.list_messages(uuid)           from public;
revoke all on function public.send_message(uuid, text)      from public;
grant execute on function public.get_state(uuid)            to anon, authenticated;
grant execute on function public.save_state(uuid, jsonb)    to anon, authenticated;
grant execute on function public.list_messages(uuid)        to anon, authenticated;
grant execute on function public.send_message(uuid, text)   to anon, authenticated;
