-- Fixed vs flexible schedule blocks. Safe to re-run.
-- Also included in supabase/schema.sql.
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
