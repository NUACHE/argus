import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { SchedulePageContent } from "@/components/schedule/schedule-page-content";
import { createClient } from "@/lib/supabase/server";
import type { DayNote, ScheduleItem } from "@/lib/schedule-data";

export default async function SchedulePage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let items: ScheduleItem[] = [];
  let notes: DayNote[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    const [itemsResult, notesResult] = await Promise.all([
      supabase
        .from("schedule_items")
        .select("id, day_of_week, start_time, end_time, title, sub, category"),
      supabase.from("schedule_day_notes").select("day_of_week, note"),
    ]);

    if (itemsResult.error || notesResult.error) {
      schemaMissing = true;
    } else {
      items = (itemsResult.data ?? []) as ScheduleItem[];
      notes = (notesResult.data ?? []) as DayNote[];
    }
  }

  return (
    <>
      <DashboardHeader title="Schedule" subtitle="Your week, structured" />
      {configured && !schemaMissing ? (
        <SchedulePageContent initialItems={items} initialNotes={notes} />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
