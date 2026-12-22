import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { SchedulePageContent } from "@/components/schedule/schedule-page-content";
import { createClient } from "@/lib/supabase/server";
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
  addDays,
  scheduleItemColumns,
  scheduleLogColumns,
  type DayNote,
  type ScheduleItem,
  type ScheduleLog,
} from "@/lib/schedule-data";

// Logs for roughly six weeks either side of today come with the page; the
// client fetches any other week on demand as you navigate. The window is
// wide enough that the user's timezone vs. the server's never matters.
const LOG_WINDOW_DAYS = 42;

export default async function SchedulePage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const todayUtc = new Date().toISOString().slice(0, 10);
  const logRange = { from: addDays(todayUtc, -LOG_WINDOW_DAYS), to: addDays(todayUtc, LOG_WINDOW_DAYS) };

  let items: ScheduleItem[] = [];
  let notes: DayNote[] = [];
  let logs: ScheduleLog[] = [];
  let goals: Goal[] = [];
  let contributions: Contribution[] = [];
  let milestones: Milestone[] = [];
  let areaPriorities: AreaPriorities = {};
  // Recent check-in dates and weekly-review weeks, for the "check in" / "review" nudges.
  let checkinDates: string[] = [];
  let reviewWeeks: string[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    const [itemsResult, notesResult, logsResult, goalsResult, contributionsResult, milestonesResult, areasResult] =
      await Promise.all([
      supabase.from("schedule_items").select(scheduleItemColumns),
      supabase.from("schedule_day_notes").select("day_of_week, note"),
      supabase
        .from("schedule_logs")
        .select(scheduleLogColumns)
        .gte("date", logRange.from)
        .lte("date", logRange.to),
      supabase.from("goals").select(goalColumns).order("name"),
      supabase
        .from("goal_contributions")
        .select(contributionColumns)
        .gte("occurred_at", `${logRange.from}T00:00:00Z`)
        .lte("occurred_at", `${logRange.to}T23:59:59Z`),
      supabase.from("goal_milestones").select(milestoneColumns),
      supabase.from("life_area_settings").select("area, priority"),
    ]);

    const [recentCheckins, recentReviews] = await Promise.all([
      supabase.from("daily_checkins").select("date").gte("date", addDays(todayUtc, -2)),
      supabase.from("reviews").select("period_start").eq("period", "week").gte("period_start", addDays(todayUtc, -14)),
    ]);
    // Optional: before the check-ins migration runs these tables don't exist.
    checkinDates = recentCheckins.error ? [] : (recentCheckins.data ?? []).map((r) => r.date);
    reviewWeeks = recentReviews.error ? [] : (recentReviews.data ?? []).map((r) => r.period_start);

    if (itemsResult.error || notesResult.error || logsResult.error) {
      schemaMissing = true;
    } else {
      items = (itemsResult.data ?? []) as ScheduleItem[];
      notes = (notesResult.data ?? []) as DayNote[];
      logs = (logsResult.data ?? []) as ScheduleLog[];
      // Goals are optional here — if they can't be read, the schedule still works.
      if (!goalsResult.error && !contributionsResult.error) {
        goals = (goalsResult.data ?? []) as Goal[];
        contributions = (contributionsResult.data ?? []) as Contribution[];
        milestones = (milestonesResult.data ?? []) as Milestone[];
        areaPriorities = toAreaPriorities(areasResult.data ?? []);
      }
    }
  }

  return (
    <>
      <DashboardHeader title="Schedule" subtitle="Plan the week, track what actually happened" />
      {configured && !schemaMissing ? (
        <SchedulePageContent
          initialItems={items}
          initialNotes={notes}
          initialLogs={logs}
          initialLogRange={logRange}
          initialGoals={goals}
          initialContributions={contributions}
          milestones={milestones}
          areaPriorities={areaPriorities}
          checkinDates={checkinDates}
          reviewWeeks={reviewWeeks}
        />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
