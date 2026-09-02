import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AddGoalDialog } from "@/components/goals/add-goal-dialog";
import { formatCurrencyParts, DISPLAY_CURRENCY } from "@/lib/currency";
import { computeGoalsSummary, type Goal } from "@/lib/goals-data";

export function GoalsSummaryBar({
  goals,
  onAddGoal,
}: {
  goals: Goal[];
  onAddGoal: (goal: Goal) => void;
}) {
  const summary = computeGoalsSummary(goals);
  const hasSavingsGoals = summary.moneyGoalsCount > 0;
  const saved = formatCurrencyParts(summary.totalSaved, DISPLAY_CURRENCY);

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Average progress</p>
          <p className="mt-1 text-3xl font-bold tracking-tight">{summary.averageProgress}%</p>
          <p className="mt-1 text-sm text-muted-foreground">
            across {goals.length} {goals.length === 1 ? "goal" : "goals"}
          </p>
        </div>

        <AddGoalDialog onAdded={onAddGoal} />
      </div>

      <Progress value={summary.averageProgress} className="mt-5 h-2" />

      {hasSavingsGoals && (
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {saved.whole}
            {saved.cents}
          </span>{" "}
          saved of {DISPLAY_CURRENCY} {summary.totalTarget.toLocaleString()} across{" "}
          {summary.moneyGoalsCount} savings {summary.moneyGoalsCount === 1 ? "goal" : "goals"}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-success-foreground px-2.5 py-1 text-xs font-semibold text-success">
          {summary.activeGoalsCount} active
        </span>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          {summary.completedGoalsCount} completed
        </span>
      </div>
    </Card>
  );
}
