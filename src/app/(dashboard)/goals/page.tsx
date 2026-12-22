import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { GoalsPageContent } from "@/components/goals/goals-page-content";
import type { LinkedBlock } from "@/components/goals/life-goal-card";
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

export default async function GoalsPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let goals: Goal[] = [];
  let contributions: Contribution[] = [];
  let milestones: Milestone[] = [];
  let linkedBlocks: LinkedBlock[] = [];
  let areaPriorities: AreaPriorities = {};
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    // Every contribution is loaded: the period breakdowns need the full
    // history, and one person's year of entries is small.
    const [goalsResult, contributionsResult, milestonesResult, blocksResult, areasResult] = await Promise.all([
      supabase.from("goals").select(goalColumns).order("target_date", { ascending: true }),
      supabase.from("goal_contributions").select(contributionColumns),
      supabase.from("goal_milestones").select(milestoneColumns),
      supabase
        .from("schedule_items")
        .select("id, title, day_of_week, date, ends_on, goal_id, goal_amount")
        .not("goal_id", "is", null),
      supabase.from("life_area_settings").select("area, priority"),
    ]);

    if (
      goalsResult.error ||
      contributionsResult.error ||
      milestonesResult.error ||
      blocksResult.error ||
      areasResult.error
    ) {
      schemaMissing = true;
    } else {
      goals = (goalsResult.data ?? []) as Goal[];
      contributions = (contributionsResult.data ?? []) as Contribution[];
      milestones = (milestonesResult.data ?? []) as Milestone[];
      linkedBlocks = (blocksResult.data ?? []) as LinkedBlock[];
      areaPriorities = toAreaPriorities(areasResult.data ?? []);
    }
  }

  return (
    <>
      <DashboardHeader title="Goals" subtitle="Your life plan: areas, goals, milestones and pace" />
      {configured && !schemaMissing ? (
        <GoalsPageContent
          initialGoals={goals}
          initialContributions={contributions}
          initialMilestones={milestones}
          linkedBlocks={linkedBlocks}
          areaPriorities={areaPriorities}
        />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
