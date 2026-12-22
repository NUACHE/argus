import { Card } from "@/components/ui/card";
import {
  colorForGoalCategory,
  formatContributionAmount,
  formatRelativeDate,
  iconForGoalCategory,
  type Contribution,
  type Goal,
} from "@/lib/goals-data";

export function RecentContributionsCard({
  contributions,
  goals,
}: {
  contributions: Contribution[];
  goals: Goal[];
}) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Recent contributions</h2>

      {contributions.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No contributions logged yet. Use the + button on a goal to log progress.
        </p>
      ) : (
        <ul className="mt-4 space-y-1">
          {contributions.map((c) => {
            const goal = goals.find((g) => g.id === c.goal_id);
            if (!goal) return null;
            const Icon = iconForGoalCategory(goal.category);
            const color = colorForGoalCategory(goal.category);

            return (
              <li key={c.id} className="flex items-center justify-between rounded-2xl px-2 py-2.5">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${color}1f`, color }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="font-bold">{goal.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatRelativeDate(c.occurred_at)}
                      {c.type !== "contribution" && ` · ${c.type === "return" ? "Return" : "Withdrawal"}`}
                    </p>
                  </div>
                </div>

                <span
                  className={
                    c.type === "withdrawal"
                      ? "text-sm font-semibold text-destructive"
                      : "text-sm font-semibold text-success"
                  }
                >
                  {formatContributionAmount(goal, c.amount, c.type)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
