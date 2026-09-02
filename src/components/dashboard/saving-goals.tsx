import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { GoalProgress } from "@/lib/dashboard-data";

export function SavingGoals({ goals }: { goals: GoalProgress[] }) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Saving goals</h2>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border">
          <ArrowUpRight className="h-4 w-4 text-foreground/60" />
        </span>
      </div>

      {goals.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No active goals yet.</p>
      ) : (
        <div className="mt-5 space-y-5">
          {goals.map((goal) => (
            <div key={goal.id}>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">{goal.name}</span>
                <span className="font-medium">{goal.targetLabel}</span>
              </div>
              <div className="relative">
                <Progress value={goal.percent} className="h-6 rounded-full bg-secondary" />
                <span
                  className="absolute top-1/2 -translate-y-1/2 text-xs font-semibold"
                  style={
                    goal.percent >= 15
                      ? { left: "0.5rem", color: "var(--primary-foreground)" }
                      : { left: `calc(${goal.percent}% + 0.5rem)`, color: "var(--foreground)" }
                  }
                >
                  {goal.percent}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
