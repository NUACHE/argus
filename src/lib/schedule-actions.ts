// Client-side writes for the schedule. Every call goes through the browser
// Supabase client, so Row Level Security scopes it to the signed-in user.

import { createClient } from "@/lib/supabase/client";
import { contributionColumns, goalColumns, type Contribution, type Goal } from "@/lib/goals-data";
import {
  addDays,
  dayOfWeekFor,
  scheduleItemColumns,
  scheduleLogColumns,
  type DateKey,
  type ScheduleItem,
  type ScheduleLog,
  type ScheduleStatus,
} from "@/lib/schedule-data";

async function requireUserId() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to be signed in to do that.");
  return { supabase, userId: user.id };
}

export async function fetchLogs(from: DateKey, to: DateKey): Promise<ScheduleLog[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("schedule_logs")
    .select(scheduleLogColumns)
    .gte("date", from)
    .lte("date", to);
  if (error) throw new Error(error.message);
  return (data ?? []) as ScheduleLog[];
}

/** Marks a block's outcome on a date. `null` clears it back to "not marked". */
export async function setStatus(
  item: ScheduleItem,
  date: DateKey,
  status: Exclude<ScheduleStatus, "rescheduled"> | null
): Promise<ScheduleLog | null> {
  const { supabase, userId } = await requireUserId();

  if (status === null) {
    const { error } = await supabase
      .from("schedule_logs")
      .delete()
      .eq("item_id", item.id)
      .eq("date", date);
    if (error) throw new Error(error.message);
    return null;
  }

  const { data, error } = await supabase
    .from("schedule_logs")
    .upsert(
      {
        user_id: userId,
        item_id: item.id,
        date,
        status,
        moved_item_id: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "item_id,date" }
    )
    .select(scheduleLogColumns)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't save that.");
  return data as ScheduleLog;
}

/**
 * Moves one occurrence of a block to another date/time. The original
 * occurrence is logged as "rescheduled" and a one-off copy is created where
 * it was moved to (or the existing copy is updated if it was already moved).
 */
export async function reschedule(
  item: ScheduleItem,
  date: DateKey,
  target: { date: DateKey; start_time: string; end_time: string },
  existingMovedItemId: string | null
): Promise<{ moved: ScheduleItem; log: ScheduleLog }> {
  const { supabase, userId } = await requireUserId();

  const fields = {
    date: target.date,
    day_of_week: dayOfWeekFor(target.date),
    start_time: target.start_time,
    end_time: target.end_time,
  };

  const movedResult = existingMovedItemId
    ? await supabase
        .from("schedule_items")
        .update(fields)
        .eq("id", existingMovedItemId)
        .select(scheduleItemColumns)
        .single()
    : await supabase
        .from("schedule_items")
        .insert({
          ...fields,
          user_id: userId,
          title: item.title,
          sub: item.sub,
          category: item.category,
          goal_id: item.goal_id,
          goal_amount: item.goal_amount,
          rescheduled_from: item.id,
        })
        .select(scheduleItemColumns)
        .single();

  if (movedResult.error || !movedResult.data) {
    throw new Error(movedResult.error?.message ?? "Couldn't reschedule that.");
  }
  const moved = movedResult.data as ScheduleItem;

  const { data, error } = await supabase
    .from("schedule_logs")
    .upsert(
      {
        user_id: userId,
        item_id: item.id,
        date,
        status: "rescheduled",
        moved_item_id: moved.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "item_id,date" }
    )
    .select(scheduleLogColumns)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't reschedule that.");

  return { moved, log: data as ScheduleLog };
}

/** Undoes a reschedule: removes the moved copy and clears the original's status. */
export async function undoReschedule(item: ScheduleItem, date: DateKey, movedItemId: string | null) {
  const supabase = createClient();
  if (movedItemId) {
    const { error } = await supabase.from("schedule_items").delete().eq("id", movedItemId);
    if (error) throw new Error(error.message);
  }
  await setStatus(item, date, null);
}

export async function deleteItem(itemId: string) {
  const supabase = createClient();
  const { error } = await supabase.from("schedule_items").delete().eq("id", itemId);
  if (error) throw new Error(error.message);
}

/**
 * Stops a recurring block from `date` onward while keeping what was logged
 * before it. If the block would no longer occur at all, it's deleted outright.
 * Returns the updated item, or null if it was deleted.
 */
export async function endRecurringFrom(item: ScheduleItem, date: DateKey): Promise<ScheduleItem | null> {
  const endsOn = addDays(date, -1);
  if (item.starts_on && endsOn < item.starts_on) {
    await deleteItem(item.id);
    return null;
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("schedule_items")
    .update({ ends_on: endsOn })
    .eq("id", item.id)
    .select(scheduleItemColumns)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't remove that block.");
  return data as ScheduleItem;
}

/** Goals plus their contributions in a date range — refreshes the schedule's goals panel. */
export async function fetchGoalProgress(
  from: DateKey,
  to: DateKey
): Promise<{ goals: Goal[]; contributions: Contribution[] }> {
  const supabase = createClient();
  const [goalsResult, contributionsResult] = await Promise.all([
    supabase.from("goals").select(goalColumns),
    supabase
      .from("goal_contributions")
      .select(contributionColumns)
      // Noon-anchored entries can sit up to half a day either side of a local date.
      .gte("occurred_at", `${addDays(from, -1)}T00:00:00Z`)
      .lte("occurred_at", `${addDays(to, 1)}T23:59:59Z`),
  ]);
  if (goalsResult.error) throw new Error(goalsResult.error.message);
  if (contributionsResult.error) throw new Error(contributionsResult.error.message);
  return {
    goals: (goalsResult.data ?? []) as Goal[],
    contributions: (contributionsResult.data ?? []) as Contribution[],
  };
}
