import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { SchedulePageContent } from "@/components/schedule/schedule-page-content";
import { createClient } from "@/lib/supabase/server";
import { contributionColumns, goalColumns, type Contribution, type Goal } from "@/lib/goals-data";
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
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    const [itemsResult, notesResult, logsResult, goalsResult, contributionsResult] = await Promise.all([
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
    ]);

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
        />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
