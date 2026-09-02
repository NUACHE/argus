import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  colorForGoalCategory,
  formatCountdown,
  formatGoalAmount,
  iconForGoalCategory,
  goalPercent,
  suggestedPace,
  type Goal,
} from "@/lib/goals-data";

export function NextGoalCard({ goal }: { goal: Goal | null }) {
  if (!goal) return null;

  const percent = goalPercent(goal);
  const color = colorForGoalCategory(goal.category);
  const Icon = iconForGoalCategory(goal.category);

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Next up</h2>

      <div className="mt-4 flex items-center gap-3">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${color}1f`, color }}
        >
          {/* eslint-disable-next-line react-hooks/static-components -- Icon is a stable, module-level component from a lookup table, not one created during render */}
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="font-bold">{goal.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatCountdown(goal.target_date, percent)}
          </p>
        </div>
      </div>

      <Progress value={percent} className="mt-4 h-2" />

      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{formatGoalAmount(goal, goal.current)}</span>
        <span className="font-semibold">{percent}%</span>
      </div>

      <p className="mt-4 rounded-2xl bg-secondary p-4 text-sm text-foreground/80">
        {suggestedPace(goal)}
      </p>
    </Card>
  );
}
