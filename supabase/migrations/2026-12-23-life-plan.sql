-- 2027 life plan: 13 life areas with adjustable priorities, richer goals
-- (description, priority, status, notes, milestones), and typed money
-- entries (contribution / return / withdrawal). Safe to re-run.
-- Also included in supabase/schema.sql.

-- 1. Thirteen life areas ------------------------------------------------------
-- Every goal belongs to an area. Money goals go under "finance". The first
-- version had 4 areas: mind → intellect, work → career.
alter table public.goals drop constraint if exists goals_area_check;
update public.goals set area = 'intellect' where area = 'mind';
update public.goals set area = 'career' where area = 'work';
update public.goals set area = 'finance' where area is null;
alter table public.goals add constraint goals_area_check check (
  area is null or area in (
    'health', 'intellect', 'social', 'communication', 'language', 'creativity', 'music',
    'career', 'finance', 'relationships', 'experiences', 'wellbeing', 'lifestyle'
  )
);
update public.goals set start_date = created_at::date where start_date is null;
alter table public.goals alter column start_date set default current_date;

-- 2. Richer goals -------------------------------------------------------------
-- kind: money (currency), count (books, sessions…), milestones (progress =
-- share of the goal's milestones done — for goals that aren't a number).
alter table public.goals drop constraint if exists goals_kind_check;
alter table public.goals add constraint goals_kind_check
  check (kind in ('money', 'count', 'milestones'));

alter table public.goals add column if not exists description text;
alter table public.goals add column if not exists notes text;
alter table public.goals add column if not exists priority text not null default 'medium';
alter table public.goals drop constraint if exists goals_priority_check;
alter table public.goals add constraint goals_priority_check
  check (priority in ('high', 'medium', 'low'));
alter table public.goals add column if not exists status text not null default 'active';
alter table public.goals drop constraint if exists goals_status_check;
alter table public.goals add constraint goals_status_check
  check (status in ('active', 'paused', 'completed', 'dropped'));

-- 3. Milestones ---------------------------------------------------------------
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  due_date date,
  done_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists goal_milestones_goal_idx on public.goal_milestones (goal_id);

alter table public.goal_milestones enable row level security;

drop policy if exists "Users can manage their own goal milestones" on public.goal_milestones;
create policy "Users can manage their own goal milestones"
  on public.goal_milestones for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  );

-- 4. Area priorities (adjustable through the year) ----------------------------
-- No row = the app's default for that area.
create table if not exists public.life_area_settings (
  user_id uuid not null references auth.users(id) on delete cascade,
  area text not null check (area in (
    'health', 'intellect', 'social', 'communication', 'language', 'creativity', 'music',
    'career', 'finance', 'relationships', 'experiences', 'wellbeing', 'lifestyle'
  )),
  priority text not null check (priority in ('high', 'medium', 'low', 'paused')),
  updated_at timestamptz not null default now(),
  primary key (user_id, area)
);

alter table public.life_area_settings enable row level security;

drop policy if exists "Users can manage their own life area settings" on public.life_area_settings;
create policy "Users can manage their own life area settings"
  on public.life_area_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Typed money entries ------------------------------------------------------
-- Amounts are always positive; the type says which way they move the goal.
-- "Planned" isn't stored — it's the goal's monthly pace.
alter table public.goal_contributions add column if not exists type text not null default 'contribution';
alter table public.goal_contributions drop constraint if exists goal_contributions_type_check;
alter table public.goal_contributions add constraint goal_contributions_type_check
  check (type in ('contribution', 'return', 'withdrawal'));

-- Replaces the 4-argument version (two overloads would make RPC calls ambiguous).
drop function if exists public.add_goal_contribution(uuid, uuid, numeric, timestamptz);
create or replace function public.add_goal_contribution(
  p_user_id uuid,
  p_goal_id uuid,
  p_amount numeric,
  p_occurred_at timestamptz default now(),
  p_type text default 'contribution'
)
returns public.goal_contributions
language plpgsql
security invoker
as $$
declare
  v_contribution public.goal_contributions;
begin
  insert into public.goal_contributions (user_id, goal_id, amount, occurred_at, type)
  values (p_user_id, p_goal_id, p_amount, p_occurred_at, p_type)
  returning * into v_contribution;

  update public.goals
  set current = current + case when p_type = 'withdrawal' then -p_amount else p_amount end
  where id = p_goal_id and user_id = p_user_id;

  return v_contribution;
end;
$$;

grant execute on function public.add_goal_contribution to authenticated;
