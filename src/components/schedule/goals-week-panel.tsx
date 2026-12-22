"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarPlus, Flag, PiggyBank, Target } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatGoalAmount, type Goal } from "@/lib/goals-data";
import { formatAmount } from "@/lib/life-goals";
import { fromDateKey } from "@/lib/dates";
import { colorForGoal, type GoalWeekSummary } from "@/lib/schedule-goals";

// Enough to cover the top priorities without turning the panel into the whole plan.
const VISIBLE = 8;

function amount(goal: Goal, value: number) {
  return goal.kind === "money" ? formatGoalAmount(goal, value) : `${formatAmount(value)} ${goal.unit ?? ""}`.trim();
}

/**
 * Sits beside the schedule: for the week being viewed, what each goal needs,
 * what's been logged, and whether the schedule plans enough time for it.
 */
export function GoalsWeekPanel({
  summaries,
  isCurrentWeek,
  onSchedule,
}: {
  summaries: GoalWeekSummary[];
  isCurrentWeek: boolean;
  onSchedule: (goal: Goal) => void;
}) {
  const [showAll, setShowAll] = React.useState(false);
  const visible = showAll ? summaries : summaries.slice(0, VISIBLE);
  const life = visible.filter((s) => s.period !== "month");
  const money = visible.filter((s) => s.period === "month");

  return (
    <Card className="rounded-3xl border-border/60 p-5 shadow-none">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{isCurrentWeek ? "Goals this week" : "Goals that week"}</h2>
        <Link href="/goals" className="text-xs font-medium text-muted-foreground hover:text-foreground">
          All goals
        </Link>
      </div>

      {summaries.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No active goals for this week.{" "}
          <Link href="/goals" className="font-medium text-primary hover:underline">
            Set your 2027 goals
          </Link>{" "}
          and they&apos;ll show up here next to your schedule.
        </p>
      ) : (
        <div className="mt-3 space-y-4">
          {life.length > 0 && (
            <ul className="space-y-3">
              {life.map((s) => (
                <GoalLine key={s.goal.id} summary={s} onSchedule={onSchedule} />
              ))}
            </ul>
          )}
          {money.length > 0 && (
            <div className={life.length > 0 ? "border-t border-border/60 pt-4" : undefined}>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <PiggyBank className="h-3.5 w-3.5" />
                Money · this month
              </p>
              <ul className="space-y-3">
                {money.map((s) => (
                  <GoalLine key={s.goal.id} summary={s} onSchedule={onSchedule} />
                ))}
              </ul>
            </div>
          )}
          {summaries.length > VISIBLE && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {showAll ? "Show top priorities only" : `Show all ${summaries.length} goals`}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

function GoalLine({ summary, onSchedule }: { summary: GoalWeekSummary; onSchedule: (goal: Goal) => void }) {
  const { goal, logged, target, planned, plannedBlocks } = summary;
  const color = colorForGoal(goal);

  if (summary.period === "milestones") {
    return (
      <li>
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <span className="truncate">{goal.name}</span>
        </p>
        <ul className="mt-1 space-y-0.5 pl-3.5">
          {summary.dueMilestones.slice(0, 2).map((m) => (
            <li key={m.id} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flag className="h-3 w-3 shrink-0" />
              <span className="truncate">{m.title}</span>
              {m.due_date && (
                <span className="shrink-0">
                  · {fromDateKey(m.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </span>
              )}
            </li>
          ))}
        </ul>
      </li>
    );
  }
  const ratio = target > 0 ? Math.min(1, logged / target) : 1;
  const met = logged >= target;
  // Only flag a shortfall the schedule could fix: some is planned, but less than needed.
  const underPlanned = plannedBlocks > 0 && !met && logged + planned < target;

  return (
    <li>
      <div className="flex items-baseline justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <span className="truncate">{goal.name}</span>
        </p>
        <span className={cn("shrink-0 text-xs tabular-nums", met ? "font-semibold text-emerald-600" : "text-muted-foreground")}>
          {amount(goal, logged)} / {amount(goal, target)}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-secondary">
        <div className="h-full rounded-full" style={{ width: `${ratio * 100}%`, backgroundColor: color }} />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
        {plannedBlocks > 0 ? (
          <span className={cn("flex items-center gap-1", underPlanned ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
            <Target className="h-3 w-3" />
            {plannedBlocks} {plannedBlocks === 1 ? "block" : "blocks"} planned ({amount(goal, planned)})
            {underPlanned && " · not enough"}
          </span>
        ) : (
          <span className="text-muted-foreground">Not in your schedule</span>
        )}
        {(plannedBlocks === 0 || underPlanned) && (
          <button
            type="button"
            onClick={() => onSchedule(goal)}
            className="flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Schedule it
          </button>
        )}
      </div>
    </li>
  );
}
