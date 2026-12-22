// Client-side reads/writes for check-ins and reviews (RLS scopes everything
// to the signed-in user).

import { createClient } from "@/lib/supabase/client";
import { addDays, type DateKey } from "@/lib/dates";
import {
  contributionColumns,
  goalColumns,
  milestoneColumns,
  type Contribution,
  type Goal,
  type Milestone,
} from "@/lib/goals-data";
import { toAreaPriorities, type AreaPriorities } from "@/lib/life-goals";
import {
  scheduleItemColumns,
  scheduleLogColumns,
  type ScheduleItem,
  type ScheduleLog,
} from "@/lib/schedule-data";
import {
  checkinColumns,
  reviewColumns,
  type Checkin,
  type Review,
  type ReviewPeriod,
} from "@/lib/reflect-data";

async function userId() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You need to be signed in.");
  return { supabase, id: user.id };
}

export async function saveCheckin(checkin: Checkin): Promise<Checkin> {
  const { supabase, id } = await userId();
  const { data, error } = await supabase
    .from("daily_checkins")
    .upsert({ ...checkin, user_id: id, updated_at: new Date().toISOString() }, { onConflict: "user_id,date" })
    .select(checkinColumns)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't save your check-in.");
  return data as Checkin;
}

/** Creates or updates the review for its period (one per period). */
export async function saveReview(review: Omit<Review, "id">): Promise<Review> {
  const { supabase, id } = await userId();
  const { data, error } = await supabase
    .from("reviews")
    .upsert({ ...review, user_id: id, updated_at: new Date().toISOString() }, { onConflict: "user_id,period,period_start" })
    .select(reviewColumns)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't save your review.");
  return data as Review;
}

export type ReviewData = {
  items: ScheduleItem[];
  logs: ScheduleLog[];
  goals: Goal[];
  contributions: Contribution[];
  milestones: Milestone[];
  checkins: Checkin[];
  areaPriorities: AreaPriorities;
};

/** Everything a review needs for one period. */
export async function loadReviewData(from: DateKey, to: DateKey): Promise<ReviewData> {
  const supabase = createClient();
  const [items, logs, goals, contributions, milestones, checkins, areas] = await Promise.all([
    supabase.from("schedule_items").select(scheduleItemColumns),
    supabase.from("schedule_logs").select(scheduleLogColumns).gte("date", from).lte("date", to),
    supabase.from("goals").select(goalColumns),
    supabase
      .from("goal_contributions")
      .select(contributionColumns)
      // Entries are noon-anchored; a day either side covers any timezone.
      .gte("occurred_at", `${addDays(from, -1)}T00:00:00Z`)
      .lte("occurred_at", `${addDays(to, 1)}T23:59:59Z`),
    supabase.from("goal_milestones").select(milestoneColumns),
    supabase.from("daily_checkins").select(checkinColumns).gte("date", from).lte("date", to),
    supabase.from("life_area_settings").select("area, priority"),
  ]);
  const failed = [items, logs, goals, contributions, milestones, checkins, areas].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  return {
    items: (items.data ?? []) as ScheduleItem[],
    logs: (logs.data ?? []) as ScheduleLog[],
    goals: (goals.data ?? []) as Goal[],
    contributions: (contributions.data ?? []) as Contribution[],
    milestones: (milestones.data ?? []) as Milestone[],
    checkins: (checkins.data ?? []) as Checkin[],
    areaPriorities: toAreaPriorities(areas.data ?? []),
  };
}

export async function fetchReview(period: ReviewPeriod, start: DateKey): Promise<Review | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select(reviewColumns)
    .eq("period", period)
    .eq("period_start", start)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Review | null) ?? null;
}
