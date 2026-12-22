"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LifeGoalCard, type LinkedBlock } from "@/components/goals/life-goal-card";
import { LifeGoalFormDialog } from "@/components/goals/life-goal-form-dialog";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { useToday } from "@/lib/use-today";
import { fromDateKey } from "@/lib/dates";
import type { Contribution, Goal, Milestone } from "@/lib/goals-data";
import {
  areaPriorityLabels,
  asLifeGoal,
  defaultGoalRange,
  goalPriorityRank,
  paceStatus,
  sortAreas,
  withMilestoneProgress,
  type AreaPriorities,
  type AreaPriority,
  type LifeArea,
} from "@/lib/life-goals";

const priorityDot: Record<AreaPriority, string> = {
  high: "bg-primary",
  medium: "bg-foreground/40",
  low: "bg-foreground/15",
  paused: "border border-foreground/30 bg-transparent",
};

export function LifeGoalsView({
  goals: rawGoals,
  contributions,
  milestones,
  linkedBlocks,
  areaPriorities: initialPriorities,
  onSaved,
  onDeleted,
  onLogged,
  onMilestonesChange,
}: {
  goals: Goal[];
  contributions: Contribution[];
  milestones: Milestone[];
  linkedBlocks: LinkedBlock[];
  areaPriorities: AreaPriorities;
  onSaved: (goal: Goal) => void;
  onDeleted: (id: string) => void;
  onLogged: (contribution: Contribution) => void;
  onMilestonesChange: (goalId: string, milestones: Milestone[]) => void;
}) {
  const today = useToday();
  const [addArea, setAddArea] = React.useState<LifeArea | null>(null);
  const [priorities, setPriorities] = React.useState(initialPriorities);
  const [error, setError] = React.useState<string | null>(null);

  if (!today) {
    return <Card className="h-64 animate-pulse rounded-3xl border-border/60 shadow-none" />;
  }

  const goals = rawGoals.map(asLifeGoal);
  const year = fromDateKey(defaultGoalRange(today).start).getFullYear();
  const ordered = sortAreas(priorities);
  const active = goals.filter((g) => g.status === "active");
  const statuses = active.map((g) => paceStatus(withMilestoneProgress(g, milestones), today, milestones).kind);
  const onTrack = statuses.filter((s) => s === "on-track" || s === "done").length;
  const behind = statuses.filter((s) => s === "behind" || s === "ended").length;
  const focus = ordered.filter((a) => a.priority === "high").map((a) => a.area.label);

  const setAreaPriority = async (area: LifeArea, priority: AreaPriority) => {
    const previous = priorities;
    setPriorities((p) => ({ ...p, [area]: priority }));
    setError(null);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You need to be signed in.");
      const { error: e } = await supabase
        .from("life_area_settings")
        .upsert(
          { user_id: user.id, area, priority, updated_at: new Date().toISOString() },
          { onConflict: "user_id,area" }
        );
      if (e) throw new Error(e.message);
    } catch (err) {
      setPriorities(previous);
      setError(describeUnexpectedError(err));
    }
  };

  const progressOf = (areaKey: LifeArea) => {
    const areaGoals = active
      .filter((g) => g.area === areaKey)
      .map((g) => withMilestoneProgress(g, milestones))
      .filter((g) => g.target > 0);
    if (areaGoals.length === 0) return null;
    return Math.round(
      (areaGoals.reduce((sum, g) => sum + Math.min(1, g.current / g.target), 0) / areaGoals.length) * 100
    );
  };

  return (
    <div className="space-y-6">
      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{year} life plan</p>
            {active.length > 0 ? (
              <p className="mt-1 text-3xl font-bold tracking-tight">
                {onTrack}
                <span className="text-lg font-medium text-muted-foreground"> / {active.length} goals on track</span>
              </p>
            ) : (
              <p className="mt-1 text-2xl font-bold tracking-tight">No goals yet</p>
            )}
            {behind > 0 && (
              <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                {behind} {behind === 1 ? "goal needs" : "goals need"} attention
              </p>
            )}
            {focus.length > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">Focus: {focus.join(", ")}</p>
            )}
          </div>
          <Button onClick={() => setAddArea(ordered[0].area.key)} className="h-11 rounded-full px-5 text-sm font-medium">
            <Plus className="h-4 w-4" />
            Add goal
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7">
          {ordered.map(({ area, priority }) => {
            const pct = progressOf(area.key);
            const count = goals.filter((g) => g.area === area.key && g.status !== "dropped").length;
            return (
              <a
                key={area.key}
                href={`#area-${area.key}`}
                className={cn(
                  "rounded-2xl bg-secondary/60 p-3 transition-colors hover:bg-secondary",
                  priority === "paused" && "opacity-50"
                )}
              >
                <p className="flex items-center gap-1.5 truncate text-xs font-medium text-muted-foreground">
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", priorityDot[priority])} />
                  <span className="truncate">{area.label}</span>
                </p>
                <p className="mt-0.5 text-base font-bold">
                  {pct === null ? "—" : `${pct}%`}
                  <span className="ml-1 text-xs font-medium text-muted-foreground">
                    {count} {count === 1 ? "goal" : "goals"}
                  </span>
                </p>
                <div className="mt-1.5 h-1 rounded-full bg-background">
                  <div className="h-full rounded-full" style={{ width: `${pct ?? 0}%`, backgroundColor: area.color }} />
                </div>
              </a>
            );
          })}
        </div>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      </Card>

      {ordered.map(({ area, priority }) => {
        const areaGoals = goals
          .filter((g) => g.area === area.key)
          .sort(
            (a, b) =>
              Number(a.status !== "active") - Number(b.status !== "active") ||
              goalPriorityRank[a.priority] - goalPriorityRank[b.priority]
          );
        const Icon = area.icon;
        return (
          <section key={area.key} id={`area-${area.key}`} className="scroll-mt-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex min-w-0 items-center gap-2">
                <Icon className="h-4.5 w-4.5 shrink-0" style={{ color: area.color }} />
                <h2 className="font-bold">{area.label}</h2>
                <span className="hidden truncate text-sm text-muted-foreground md:inline">· {area.description}</span>
              </div>
              <div className="flex items-center gap-2">
                <Select value={priority} onValueChange={(v) => void setAreaPriority(area.key, v as AreaPriority)}>
                  <SelectTrigger size="sm" className="h-8 w-36 rounded-full text-xs" aria-label={`${area.label} priority`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(areaPriorityLabels) as AreaPriority[]).map((p) => (
                      <SelectItem key={p} value={p}>
                        {areaPriorityLabels[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => setAddArea(area.key)}
                  aria-label={`Add a ${area.label} goal`}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {priority === "paused" ? (
              <p className="rounded-3xl border border-dashed border-border px-5 py-3 text-sm text-muted-foreground">
                Paused: {areaGoals.length ? `${areaGoals.length} goal${areaGoals.length === 1 ? "" : "s"} hidden` : "nothing here"}{" "}
                and kept off the schedule&apos;s goals panel. Set a priority to bring it back.
              </p>
            ) : areaGoals.length === 0 ? (
              <button
                type="button"
                onClick={() => setAddArea(area.key)}
                className="w-full rounded-3xl border border-dashed border-border p-4 text-sm text-muted-foreground transition-colors hover:bg-accent"
              >
                No {area.label.toLowerCase()} goal yet
              </button>
            ) : (
              areaGoals.map((goal) => (
                <LifeGoalCard
                  key={goal.id}
                  goal={goal}
                  contributions={contributions}
                  milestones={milestones.filter((m) => m.goal_id === goal.id)}
                  linkedBlocks={linkedBlocks.filter((b) => b.goal_id === goal.id)}
                  today={today}
                  onUpdated={onSaved}
                  onDeleted={onDeleted}
                  onLogged={onLogged}
                  onMilestonesChange={onMilestonesChange}
                />
              ))
            )}
          </section>
        );
      })}

      <LifeGoalFormDialog
        open={addArea !== null}
        onOpenChange={(open) => !open && setAddArea(null)}
        initialArea={addArea ?? undefined}
        onSaved={onSaved}
      />
    </div>
  );
}
