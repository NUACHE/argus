-- Daily check-ins + reviews (week / month / quarter / year). Safe to re-run.
-- Also included in supabase/schema.sql. Run AFTER the season-1 seed so the
-- "Daily check-ins" / "Weekly reviews" goals exist to be wired up (step 4).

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
