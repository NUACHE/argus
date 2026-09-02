import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { GoalsPageContent } from "@/components/goals/goals-page-content";
import { createClient } from "@/lib/supabase/server";
import type { Contribution, Goal } from "@/lib/goals-data";

const RECENT_CONTRIBUTIONS_LIMIT = 8;

export default async function GoalsPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let goals: Goal[] = [];
  let contributions: Contribution[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    const [goalsResult, contributionsResult] = await Promise.all([
      supabase
        .from("goals")
        .select("id, name, category, kind, unit, target, current, target_date")
        .order("target_date", { ascending: true }),
      supabase
        .from("goal_contributions")
        .select("id, goal_id, amount, occurred_at")
        .order("occurred_at", { ascending: false })
        .limit(RECENT_CONTRIBUTIONS_LIMIT),
    ]);

    if (goalsResult.error || contributionsResult.error) {
      schemaMissing = true;
    } else {
      goals = (goalsResult.data ?? []) as Goal[];
      contributions = (contributionsResult.data ?? []) as Contribution[];
    }
  }

  return (
    <>
      <DashboardHeader title="Goals" subtitle="Save toward what matters most" />
      {configured && !schemaMissing ? (
        <GoalsPageContent initialGoals={goals} initialContributions={contributions} />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
