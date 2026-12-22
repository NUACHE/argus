-- Life goals (2027 targets) + linking schedule blocks to goals.
-- Safe to re-run. Also included in supabase/schema.sql.

-- Life goals are goals with an `area`; money goals keep area = null.
-- `start_date` is when the goal's clock starts, for pacing and the
-- quarterly / monthly / weekly breakdown.
alter table public.goals add column if not exists area text;
alter table public.goals drop constraint if exists goals_area_check;
alter table public.goals add constraint goals_area_check
  check (area is null or area in ('health', 'mind', 'social', 'work'));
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
