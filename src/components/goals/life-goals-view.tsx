"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LifeGoalCard, type LinkedBlock } from "@/components/goals/life-goal-card";
import { LifeGoalFormDialog } from "@/components/goals/life-goal-form-dialog";
import { useToday } from "@/lib/use-today";
import { fromDateKey } from "@/lib/dates";
import type { Contribution, Goal } from "@/lib/goals-data";
import {
  defaultGoalRange,
  lifeAreas,
  paceStatus,
  type LifeArea,
  type LifeGoal,
} from "@/lib/life-goals";

export function LifeGoalsView({
  goals,
  contributions,
  linkedBlocks,
  onSaved,
  onDeleted,
  onLogged,
}: {
  goals: LifeGoal[];
  contributions: Contribution[];
  linkedBlocks: LinkedBlock[];
  onSaved: (goal: Goal) => void;
  onDeleted: (id: string) => void;
  onLogged: (contribution: Contribution) => void;
}) {
  const today = useToday();
  const [addArea, setAddArea] = React.useState<LifeArea | null>(null);

  if (!today) {
    return <Card className="h-64 animate-pulse rounded-3xl border-border/60 shadow-none" />;
  }

  const year = fromDateKey(defaultGoalRange(today).start).getFullYear();
  const statuses = goals.map((g) => paceStatus(g, today).kind);
  const onTrack = statuses.filter((s) => s === "on-track" || s === "done").length;
  const behind = statuses.filter((s) => s === "behind" || s === "ended").length;

  const addDialog = (
    <LifeGoalFormDialog
      open={addArea !== null}
      onOpenChange={(open) => !open && setAddArea(null)}
      initialArea={addArea ?? undefined}
      onSaved={onSaved}
    />
  );

  if (goals.length === 0) {
    return (
      <Card className="rounded-3xl border-border/60 p-6 shadow-none sm:p-8">
        <h2 className="text-xl font-bold">Plan your {year}</h2>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Set one or two measurable goals for each area of life. Each goal is split into
          quarterly, monthly and weekly targets automatically. Link a schedule block to a goal
          and ticking it off counts as progress.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {lifeAreas.map((area) => {
            const Icon = area.icon;
            return (
              <button
                key={area.key}
                type="button"
                onClick={() => setAddArea(area.key)}
                className="flex items-start gap-3 rounded-2xl border border-border/70 p-4 text-left transition-colors hover:bg-accent"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${area.color}1f`, color: area.color }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{area.label}</span>
                  <span className="block text-xs text-muted-foreground">{area.description}</span>
                </span>
              </button>
            );
          })}
        </div>
        {addDialog}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{year} goals</p>
            <p className="mt-1 text-3xl font-bold tracking-tight">
              {onTrack}
              <span className="text-lg font-medium text-muted-foreground"> / {goals.length} on track</span>
            </p>
            {behind > 0 && (
              <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                {behind} {behind === 1 ? "goal needs" : "goals need"} attention
              </p>
            )}
          </div>
          <Button onClick={() => setAddArea("health")} className="h-11 rounded-full px-5 text-sm font-medium">
            <Plus className="h-4 w-4" />
            Add goal
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {lifeAreas.map((area) => {
            const areaGoals = goals.filter((g) => g.area === area.key);
            const avg = areaGoals.length
              ? Math.round(
                  areaGoals.reduce((sum, g) => sum + Math.min(1, g.current / g.target), 0) / areaGoals.length * 100
                )
              : null;
            return (
              <div key={area.key} className="rounded-2xl bg-secondary/60 p-3">
                <p className="text-xs font-medium text-muted-foreground">{area.label}</p>
                <p className="mt-0.5 text-lg font-bold">{avg === null ? "—" : `${avg}%`}</p>
                <div className="mt-1.5 h-1 rounded-full bg-background">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${avg ?? 0}%`, backgroundColor: area.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {lifeAreas.map((area) => {
        const areaGoals = goals.filter((g) => g.area === area.key);
        const Icon = area.icon;
        return (
          <section key={area.key} className="space-y-3">
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2">
                <Icon className="h-4.5 w-4.5" style={{ color: area.color }} />
                <h2 className="font-bold">{area.label}</h2>
                <span className="hidden text-sm text-muted-foreground sm:inline">· {area.description}</span>
              </div>
              {areaGoals.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAddArea(area.key)}
                  className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              )}
            </div>

            {areaGoals.length === 0 ? (
              <button
                type="button"
                onClick={() => setAddArea(area.key)}
                className="w-full rounded-3xl border border-dashed border-border p-5 text-sm text-muted-foreground transition-colors hover:bg-accent"
              >
                No {area.label.toLowerCase()} goal yet. Add one to keep the year balanced.
              </button>
            ) : (
              areaGoals.map((goal) => (
                <LifeGoalCard
                  key={goal.id}
                  goal={goal}
                  contributions={contributions}
                  linkedBlocks={linkedBlocks.filter((b) => b.goal_id === goal.id)}
                  today={today}
                  onUpdated={onSaved}
                  onDeleted={onDeleted}
                  onLogged={onLogged}
                />
              ))
            )}
          </section>
        );
      })}

      {addDialog}
    </div>
  );
}
