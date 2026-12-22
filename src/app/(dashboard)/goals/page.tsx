import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { GoalsPageContent } from "@/components/goals/goals-page-content";
import { createClient } from "@/lib/supabase/server";
import { goalColumns, type Contribution, type Goal } from "@/lib/goals-data";
import type { LinkedBlock } from "@/components/goals/life-goal-card";

const RECENT_CONTRIBUTIONS_LIMIT = 8;
const contributionColumns = "id, goal_id, amount, occurred_at";

export default async function GoalsPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let goals: Goal[] = [];
  let moneyContributions: Contribution[] = [];
  let lifeContributions: Contribution[] = [];
  let linkedBlocks: LinkedBlock[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    const goalsResult = await supabase
      .from("goals")
      .select(goalColumns)
      .order("target_date", { ascending: true });

    if (goalsResult.error) {
      schemaMissing = true;
    } else {
      goals = (goalsResult.data ?? []) as Goal[];
      const moneyIds = goals.filter((g) => !g.area).map((g) => g.id);
      const lifeIds = goals.filter((g) => g.area).map((g) => g.id);

      // Life goals need every contribution (for the period breakdown); money
      // goals only show the latest few.
      const [moneyResult, lifeResult, blocksResult] = await Promise.all([
        moneyIds.length
          ? supabase
              .from("goal_contributions")
              .select(contributionColumns)
              .in("goal_id", moneyIds)
              .order("occurred_at", { ascending: false })
              .limit(RECENT_CONTRIBUTIONS_LIMIT)
          : null,
        lifeIds.length
          ? supabase.from("goal_contributions").select(contributionColumns).in("goal_id", lifeIds)
          : null,
        lifeIds.length
          ? supabase
              .from("schedule_items")
              .select("id, title, day_of_week, date, ends_on, goal_id, goal_amount")
              .in("goal_id", lifeIds)
          : null,
      ]);

      if (moneyResult?.error || lifeResult?.error || blocksResult?.error) {
        schemaMissing = true;
      } else {
        moneyContributions = (moneyResult?.data ?? []) as Contribution[];
        lifeContributions = (lifeResult?.data ?? []) as Contribution[];
        linkedBlocks = (blocksResult?.data ?? []) as LinkedBlock[];
      }
    }
  }

  return (
    <>
      <DashboardHeader title="Goals" subtitle="Yearly targets, broken down and paced" />
      {configured && !schemaMissing ? (
        <GoalsPageContent
          initialGoals={goals}
          initialContributions={moneyContributions}
          initialLifeContributions={lifeContributions}
          linkedBlocks={linkedBlocks}
        />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
