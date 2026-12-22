-- FinSet database schema
--
-- Run this once in your Supabase project: Dashboard > SQL Editor > New query,
-- paste this whole file, and click Run. Safe to re-run.
--
-- Every table is scoped to the signed-in user via Row Level Security, so
-- each person only ever sees their own data.

-- 1. Profiles -----------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  timezone text default 'America/Chicago',
  currency text default 'USD',
  date_format text default 'MM/DD/YYYY',
  language text default 'en-US',
  avatar_url text,
  two_factor_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- 2. Notification settings -----------------------------------------------
create table if not exists public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email boolean not null default true,
  push boolean not null default true,
  weekly_summary boolean not null default true,
  budget_alerts boolean not null default true,
  goal_reminders boolean not null default false,
  product_updates boolean not null default false
);

alter table public.notification_settings enable row level security;

drop policy if exists "Users can manage their own notification settings" on public.notification_settings;
create policy "Users can manage their own notification settings"
  on public.notification_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Transactions ----------------------------------------------------------
-- Note: the asset_id column (added below, after the assets table exists)
-- links each transaction to the asset it affects.
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  occurred_at timestamptz not null default now(),
  amount numeric not null,
  name text not null,
  method text not null default '',
  category text not null default 'Other',
  status text not null default 'Successful',
  include_in_budget boolean not null default true,
  created_at timestamptz not null default now()
);

-- Safe to re-run: lets a transaction (e.g. a lump-sum annual payment) be
-- excluded from monthly budget totals without affecting the asset balance
-- or the transaction history.
alter table public.transactions add column if not exists include_in_budget boolean not null default true;

alter table public.transactions enable row level security;

drop policy if exists "Users can manage their own transactions" on public.transactions;
create policy "Users can manage their own transactions"
  on public.transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists transactions_user_id_occurred_at_idx
  on public.transactions (user_id, occurred_at desc);

-- 4. Budget categories -------------------------------------------------------
-- `name` is the category (matched against transactions.category to compute
-- spend); `description` is an optional custom title for the budget card.
create table if not exists public.budget_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  monthly_limit numeric not null,
  spent numeric not null default 0,
  created_at timestamptz not null default now()
);

-- Safe to re-run: adds the description column if this table already existed.
alter table public.budget_categories add column if not exists description text;

alter table public.budget_categories enable row level security;

drop policy if exists "Users can manage their own budgets" on public.budget_categories;
create policy "Users can manage their own budgets"
  on public.budget_categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- One budget per category per user. Spend is computed live from
-- transactions (matched by category name), not stored on this table —
-- the `spent` column above is unused by the app.
alter table public.budget_categories drop constraint if exists budget_categories_user_id_name_key;
alter table public.budget_categories add constraint budget_categories_user_id_name_key unique (user_id, name);

-- 5. Assets ------------------------------------------------------------------
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  account text,
  balance numeric not null default 0,
  currency text not null default 'USD',
  change_percent numeric not null default 0,
  created_at timestamptz not null default now()
);

-- Safe to re-run: adds the currency column if this table already existed
-- from an earlier version of this schema.
alter table public.assets add column if not exists currency text not null default 'USD';

alter table public.assets enable row level security;

drop policy if exists "Users can manage their own assets" on public.assets;
create policy "Users can manage their own assets"
  on public.assets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Safe to re-run: links each transaction to the asset it affects. Deleting
-- an asset deletes its transaction history along with it.
alter table public.transactions add column if not exists asset_id uuid references public.assets(id) on delete cascade;

-- Insert a transaction and adjust the linked asset's balance in one atomic
-- step (amount is signed, so income/expense both just add to the balance).
-- Runs with the caller's own privileges, so normal RLS still applies.
-- Drop the original 7-arg signature first: `create or replace` can't change
-- a function's parameter list, it just adds an overload, which then makes
-- `grant execute` ambiguous.
drop function if exists public.add_transaction_and_adjust_asset(uuid, uuid, text, text, text, numeric, timestamptz);

create or replace function public.add_transaction_and_adjust_asset(
  p_user_id uuid,
  p_asset_id uuid,
  p_name text,
  p_method text,
  p_category text,
  p_amount numeric,
  p_occurred_at timestamptz,
  p_include_in_budget boolean default true
)
returns public.transactions
language plpgsql
security invoker
as $$
declare
  v_transaction public.transactions;
begin
  insert into public.transactions (user_id, asset_id, name, method, category, amount, occurred_at, include_in_budget)
  values (p_user_id, p_asset_id, p_name, p_method, p_category, p_amount, p_occurred_at, p_include_in_budget)
  returning * into v_transaction;

  update public.assets
  set balance = balance + p_amount
  where id = p_asset_id and user_id = p_user_id;

  return v_transaction;
end;
$$;

grant execute on function public.add_transaction_and_adjust_asset to authenticated;

-- Delete a transaction and reverse its effect on the linked asset's
-- balance, atomically. A no-op if the transaction doesn't exist or isn't
-- linked to an asset.
create or replace function public.delete_transaction_and_adjust_asset(
  p_transaction_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
security invoker
as $$
declare
  v_amount numeric;
  v_asset_id uuid;
begin
  select amount, asset_id into v_amount, v_asset_id
  from public.transactions
  where id = p_transaction_id and user_id = p_user_id;

  if not found then
    return;
  end if;

  delete from public.transactions
  where id = p_transaction_id and user_id = p_user_id;

  if v_asset_id is not null then
    update public.assets
    set balance = balance - v_amount
    where id = v_asset_id and user_id = p_user_id;
  end if;
end;
$$;

grant execute on function public.delete_transaction_and_adjust_asset to authenticated;

-- Safe to re-run: groups the two legs of a transfer together so they can be
-- deleted as a pair instead of leaving one side's balance stranded.
alter table public.transactions add column if not exists transfer_group_id uuid;

-- Move money between two of the user's own assets: creates one expense leg
-- on the source asset and one income leg on the destination asset, both
-- tagged with the same transfer_group_id and excluded from budget totals
-- (a transfer between your own accounts isn't spending). Amounts are passed
-- in separately so the caller can convert currency when the two assets
-- don't share one (e.g. a GHS account funding a USD account).
create or replace function public.transfer_between_assets(
  p_user_id uuid,
  p_from_asset_id uuid,
  p_to_asset_id uuid,
  p_from_amount numeric,
  p_to_amount numeric,
  p_from_name text,
  p_to_name text,
  p_occurred_at timestamptz
)
returns setof public.transactions
language plpgsql
security invoker
as $$
declare
  v_group_id uuid := gen_random_uuid();
  v_from public.transactions;
  v_to public.transactions;
begin
  insert into public.transactions
    (user_id, asset_id, name, method, category, amount, occurred_at, include_in_budget, transfer_group_id)
  values
    (p_user_id, p_from_asset_id, p_from_name, 'Transfer', 'Money transfer', -abs(p_from_amount), p_occurred_at, false, v_group_id)
  returning * into v_from;

  update public.assets
  set balance = balance - abs(p_from_amount)
  where id = p_from_asset_id and user_id = p_user_id;

  insert into public.transactions
    (user_id, asset_id, name, method, category, amount, occurred_at, include_in_budget, transfer_group_id)
  values
    (p_user_id, p_to_asset_id, p_to_name, 'Transfer', 'Money transfer', abs(p_to_amount), p_occurred_at, false, v_group_id)
  returning * into v_to;

  update public.assets
  set balance = balance + abs(p_to_amount)
  where id = p_to_asset_id and user_id = p_user_id;

  return next v_from;
  return next v_to;
  return;
end;
$$;

grant execute on function public.transfer_between_assets to authenticated;

-- Delete both legs of a transfer and reverse both asset balances together.
create or replace function public.delete_transfer_and_adjust_assets(
  p_transfer_group_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
security invoker
as $$
declare
  r record;
begin
  for r in
    select asset_id, amount
    from public.transactions
    where transfer_group_id = p_transfer_group_id and user_id = p_user_id
  loop
    update public.assets
    set balance = balance - r.amount
    where id = r.asset_id and user_id = p_user_id;
  end loop;

  delete from public.transactions
  where transfer_group_id = p_transfer_group_id and user_id = p_user_id;
end;
$$;

grant execute on function public.delete_transfer_and_adjust_assets to authenticated;

-- 6. Goals ---------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  kind text not null default 'money' check (kind in ('money', 'count')),
  unit text,
  target numeric not null,
  current numeric not null default 0,
  target_date date not null,
  created_at timestamptz not null default now()
);

alter table public.goals enable row level security;

drop policy if exists "Users can manage their own goals" on public.goals;
create policy "Users can manage their own goals"
  on public.goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Goal contributions ----------------------------------------------------------
create table if not exists public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  amount numeric not null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.goal_contributions enable row level security;

drop policy if exists "Users can manage their own goal contributions" on public.goal_contributions;
create policy "Users can manage their own goal contributions"
  on public.goal_contributions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- add_goal_contribution() is defined in section 8c (it needs the `type` column).

-- 8. Weekly schedule -------------------------------------------------------------
-- A recurring weekly template (one set of blocks per weekday, not tied to a
-- specific calendar date) — the same Monday repeats every week until edited.
create table if not exists public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')),
  start_time time not null,
  end_time time not null,
  title text not null,
  sub text,
  category text not null default 'Life',
  created_at timestamptz not null default now()
);

alter table public.schedule_items enable row level security;

drop policy if exists "Users can manage their own schedule items" on public.schedule_items;
create policy "Users can manage their own schedule items"
  on public.schedule_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- One optional note per weekday per user (e.g. "Project supervision 5-7pm is
-- non-negotiable"), shown as a banner above that day's blocks.
create table if not exists public.schedule_day_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')),
  note text not null,
  primary key (user_id, day_of_week)
);

alter table public.schedule_day_notes enable row level security;

drop policy if exists "Users can manage their own schedule day notes" on public.schedule_day_notes;
create policy "Users can manage their own schedule day notes"
  on public.schedule_day_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Safe to re-run: dated tracking on top of the weekly template.
--   * `date` set        → a one-off block that only happens on that date
--                          (day_of_week is kept in sync with it).
--   * `date` null       → a recurring weekly block, active between
--                          `starts_on` and `ends_on` (either may be open).
--     Removing a recurring block "from a date on" sets `ends_on`, so the
--     history logged against it before that date is kept.
--   * `rescheduled_from` → the block this one-off was moved from.
alter table public.schedule_items add column if not exists date date;
alter table public.schedule_items add column if not exists starts_on date;
alter table public.schedule_items add column if not exists ends_on date;
alter table public.schedule_items add column if not exists rescheduled_from uuid
  references public.schedule_items(id) on delete set null;

create index if not exists schedule_items_user_date_idx
  on public.schedule_items (user_id, date);

-- What actually happened to a block on a given date. No row = not marked yet.
-- A "rescheduled" log points at the one-off block it was moved to.
create table if not exists public.schedule_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.schedule_items(id) on delete cascade,
  date date not null,
  status text not null check (status in ('done', 'missed', 'skipped', 'rescheduled')),
  moved_item_id uuid references public.schedule_items(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_id, date)
);

create index if not exists schedule_logs_user_date_idx
  on public.schedule_logs (user_id, date);

alter table public.schedule_logs enable row level security;

drop policy if exists "Users can manage their own schedule logs" on public.schedule_logs;
create policy "Users can manage their own schedule logs"
  on public.schedule_logs for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.schedule_items i
      where i.id = item_id and i.user_id = auth.uid()
    )
  );

-- 8b. Life goals + schedule ↔ goal links ------------------------------------------
-- Every goal has an `area` (see 8c for the list).
-- `start_date` is when the goal's clock starts, for pacing and the
-- quarterly / monthly / weekly breakdown.
alter table public.goals add column if not exists area text;
alter table public.goals add column if not exists start_date date;

-- A schedule block can count toward a goal: each time it's marked done,
-- `goal_amount` (default 1, e.g. one session — or 5 for a 5 km run) is added.
alter table public.schedule_items add column if not exists goal_id uuid
  references public.goals(id) on delete set null;
alter table public.schedule_items add column if not exists goal_amount numeric not null default 1;

-- Contributions created by ticking a schedule block point back at the log,
-- so un-ticking it removes exactly that contribution.
alter table public.goal_contributions add column if not exists schedule_log_id uuid;
create unique index if not exists goal_contributions_schedule_log_idx
  on public.goal_contributions (schedule_log_id) where schedule_log_id is not null;

-- Keeps goal progress in step with schedule logs: marking a linked block done
-- adds a contribution (dated the day it was done) and bumps the goal; changing
-- or clearing that status takes it back off. Runs as the signed-in user, so
-- RLS still applies, and only ever touches that user's own goal.
create or replace function public.sync_schedule_log_goal()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_removed public.goal_contributions;
  v_goal uuid;
  v_amount numeric;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from goal_contributions where schedule_log_id = old.id
    returning * into v_removed;
    if v_removed.id is not null then
      update goals set current = current - v_removed.amount where id = v_removed.goal_id;
    end if;
  end if;

  if tg_op in ('INSERT', 'UPDATE') and new.status = 'done' then
    select i.goal_id, i.goal_amount into v_goal, v_amount
    from schedule_items i
    join goals g on g.id = i.goal_id and g.user_id = new.user_id
    where i.id = new.item_id;

    if v_goal is not null then
      insert into goal_contributions (user_id, goal_id, amount, occurred_at, schedule_log_id)
      values (new.user_id, v_goal, v_amount, (new.date + time '12:00') at time zone 'UTC', new.id);
      update goals set current = current + v_amount where id = v_goal;
    end if;
  end if;

  return null;
end;
$$;

drop trigger if exists schedule_logs_goal_sync on public.schedule_logs;
create trigger schedule_logs_goal_sync
  after insert or update or delete on public.schedule_logs
  for each row execute function public.sync_schedule_log_goal();

-- 8c. Life plan: 13 areas, priorities, milestones, typed money entries ---------------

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

-- 8d. Daily check-ins + reviews ------------------------------------------------------

-- 1. Daily check-ins ----------------------------------------------------------
-- One per day. Scores are 1–5. `slept_by_11` is about the night before.
-- `habits` holds the day's quick ticks, e.g. {"water": true, "protein": false}.
create table if not exists public.daily_checkins (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  mood smallint check (mood between 1 and 5),
  energy smallint check (energy between 1 and 5),
  stress smallint check (stress between 1 and 5),
  slept_by_11 boolean,
  habits jsonb not null default '{}'::jsonb,
  went_well text,
  on_mind text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

alter table public.daily_checkins enable row level security;

drop policy if exists "Users can manage their own check-ins" on public.daily_checkins;
create policy "Users can manage their own check-ins"
  on public.daily_checkins for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Reviews ------------------------------------------------------------------
-- One per period. The numbers (completion, goals, check-in averages) are
-- computed live by the app; this stores only what you write.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null check (period in ('week', 'month', 'quarter', 'year')),
  period_start date not null,
  rating smallint check (rating between 1 and 5),
  accomplished text,
  missed text,
  learned text,
  neglected text,
  change_next text,
  worries text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period, period_start)
);

alter table public.reviews enable row level security;

drop policy if exists "Users can manage their own reviews" on public.reviews;
create policy "Users can manage their own reviews"
  on public.reviews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Goals that count automatically -------------------------------------------
-- A goal can be fed by saving a check-in or a review instead of by ticking a
-- block. Each auto entry carries a `source` key so it's added once and removed
-- if the check-in / review is deleted.
alter table public.goals add column if not exists auto_source text;
alter table public.goals drop constraint if exists goals_auto_source_check;
alter table public.goals add constraint goals_auto_source_check
  check (auto_source is null or auto_source in ('checkin', 'weekly_review', 'monthly_review'));

alter table public.goal_contributions add column if not exists source text;
create unique index if not exists goal_contributions_source_idx
  on public.goal_contributions (goal_id, source) where source is not null;

create or replace function public.sync_auto_goal_entry(
  p_user uuid, p_auto_source text, p_source text, p_date date, p_add boolean
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if p_add then
    with added as (
      insert into goal_contributions (user_id, goal_id, amount, occurred_at, source)
      select p_user, g.id, 1, (p_date + time '12:00') at time zone 'UTC', p_source
      from goals g
      where g.user_id = p_user and g.auto_source = p_auto_source and g.status = 'active'
      on conflict (goal_id, source) where source is not null do nothing
      returning goal_id, amount
    )
    update goals set current = current + added.amount from added where goals.id = added.goal_id;
  else
    with removed as (
      delete from goal_contributions
      where user_id = p_user and source = p_source
      returning goal_id, amount
    )
    update goals set current = current - removed.amount from removed where goals.id = removed.goal_id;
  end if;
end;
$$;

create or replace function public.sync_checkin_goal()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform sync_auto_goal_entry(new.user_id, 'checkin', 'checkin:' || new.date, new.date, true);
  elsif tg_op = 'DELETE' then
    perform sync_auto_goal_entry(old.user_id, 'checkin', 'checkin:' || old.date, old.date, false);
  end if;
  return null;
end;
$$;

drop trigger if exists daily_checkins_goal_sync on public.daily_checkins;
create trigger daily_checkins_goal_sync
  after insert or delete on public.daily_checkins
  for each row execute function public.sync_checkin_goal();

create or replace function public.sync_review_goal()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  r public.reviews := coalesce(new, old);
  v_auto text := case r.period when 'week' then 'weekly_review' when 'month' then 'monthly_review' end;
begin
  if v_auto is not null then
    perform sync_auto_goal_entry(
      r.user_id, v_auto, 'review:' || r.period || ':' || r.period_start, r.period_start, tg_op = 'INSERT'
    );
  end if;
  return null;
end;
$$;

drop trigger if exists reviews_goal_sync on public.reviews;
create trigger reviews_goal_sync
  after insert or delete on public.reviews
  for each row execute function public.sync_review_goal();

-- 4. Wire up the 2027 goals ---------------------------------------------------
-- "Daily check-ins" now counts saved check-ins and "Weekly reviews" counts saved
-- weekly reviews, so the blocks they were linked to are unlinked (no double count).
update public.goals set auto_source = 'checkin' where name = 'Daily check-ins' and auto_source is null;
update public.goals set auto_source = 'weekly_review' where name = 'Weekly reviews' and auto_source is null;
update public.schedule_items set goal_id = null
where goal_id in (select id from public.goals where auto_source is not null);

-- 8e. Fixed vs flexible blocks ---------------------------------------------------------
--
-- Flexible = can move to another time when the day gets full or a block is
-- missed (projects, study sessions, creative and social time). Fixed = work,
-- commutes, meals, worship, sleep routines. New blocks default to fixed.
alter table public.schedule_items add column if not exists is_flexible boolean not null default false;

-- Season 1 (from 1 Jan 2027): mark the movable blocks flexible.
update public.schedule_items
set is_flexible = true
where starts_on = '2027-01-01'
  and date is null
  and is_flexible = false
  and category in ('Project', 'Study', 'Creative', 'Social')
  and title not like 'Drive%'
  and title <> 'Call home';

-- 9. To-do lists -------------------------------------------------------------
create table if not exists public.todo_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.todo_lists enable row level security;

drop policy if exists "Users can manage their own todo lists" on public.todo_lists;
create policy "Users can manage their own todo lists"
  on public.todo_lists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- `parent_id` is one level of nesting only (a task's sub-steps) — the app
-- doesn't expose deeper nesting than that, even though the self-reference
-- would technically allow it.
create table if not exists public.todo_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  list_id uuid not null references public.todo_lists(id) on delete cascade,
  parent_id uuid references public.todo_items(id) on delete cascade,
  title text not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.todo_items enable row level security;

drop policy if exists "Users can manage their own todo items" on public.todo_items;
create policy "Users can manage their own todo items"
  on public.todo_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Safe to re-run: adds reminder support to a table that may already exist
-- from an earlier version of this schema.
alter table public.todo_items add column if not exists remind_at timestamptz;
alter table public.todo_items add column if not exists reminder_sent boolean not null default false;

-- Safe to re-run: priority tags (high / medium / none) and a manual order
-- so tasks can be dragged or promoted without relying on created_at.
alter table public.todo_items add column if not exists priority text not null default 'none';
alter table public.todo_items drop constraint if exists todo_items_priority_check;
alter table public.todo_items add constraint todo_items_priority_check
  check (priority in ('high', 'medium', 'none'));
-- The backfill only runs the first time the column is added — running it on
-- every re-run would wipe out any manual ordering made since.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'todo_items' and column_name = 'sort_order'
  ) then
    alter table public.todo_items add column sort_order integer not null default 0;

    with ranked as (
      select
        id,
        row_number() over (
          partition by list_id, parent_id
          order by created_at
        ) - 1 as rn
      from public.todo_items
    )
    update public.todo_items as items
    set sort_order = ranked.rn
    from ranked
    where items.id = ranked.id;
  end if;
end $$;

-- 10. Push notification subscriptions ----------------------------------------------
-- One row per browser/device that's granted notification permission. The
-- `send-reminders` Edge Function reads these to know where to push a
-- reminder for a given user.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users can manage their own push subscriptions" on public.push_subscriptions;
create policy "Users can manage their own push subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 11. Auto-create a profile + notification row for every new signup ----------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;

  insert into public.notification_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
