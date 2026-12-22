"use client";

import * as React from "react";
import { CalendarClock, ChevronDown, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDeleteDialog } from "@/components/todo/confirm-delete-dialog";
import { LifeGoalFormDialog } from "@/components/goals/life-goal-form-dialog";
import { LogContributionDialog } from "@/components/goals/log-contribution-dialog";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { daysOfWeek, fromDateKey, type DateKey, type DayOfWeek } from "@/lib/dates";
import type { Contribution, Goal } from "@/lib/goals-data";
import {
  currentWeekTarget,
  expectedBy,
  formatAmount,
  lifeAreaByKey,
  monthTargets,
  paceStatus,
  quarterTargets,
  type LifeGoal,
  type PaceStatus,
  type PeriodTarget,
} from "@/lib/life-goals";

/** A schedule block that counts toward a goal. */
export type LinkedBlock = {
  id: string;
  title: string;
  day_of_week: DayOfWeek;
  date: string | null;
  ends_on: string | null;
  goal_id: string;
  goal_amount: number;
};

function formatDay(key: DateKey) {
  return fromDateKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function statusLabel(status: PaceStatus, unit: string) {
  switch (status.kind) {
    case "done":
      return { text: "Completed", tone: "good" as const };
    case "not-started":
      return { text: `Starts ${formatDay(status.startsOn)}`, tone: "neutral" as const };
    case "on-track":
      return status.ahead > 0
        ? { text: `Ahead by ${formatAmount(status.ahead)} ${unit}`, tone: "good" as const }
        : { text: "On track", tone: "good" as const };
    case "behind":
      return { text: `Behind by ${formatAmount(status.by)} ${unit}`, tone: "bad" as const };
    case "ended":
      return { text: `Ended ${formatAmount(status.short)} short`, tone: "bad" as const };
  }
}

const toneClasses = {
  good: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  bad: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  neutral: "bg-secondary text-foreground/70",
};

export function LifeGoalCard({
  goal,
  contributions,
  linkedBlocks,
  today,
  onUpdated,
  onDeleted,
  onLogged,
}: {
  goal: LifeGoal;
  contributions: Contribution[];
  linkedBlocks: LinkedBlock[];
  today: DateKey;
  onUpdated: (goal: Goal) => void;
  onDeleted: (id: string) => void;
  onLogged: (contribution: Contribution) => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [logOpen, setLogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const area = lifeAreaByKey[goal.area];
  const AreaIcon = area.icon;
  const unit = goal.unit ?? "";
  const percent = goal.target > 0 ? Math.min(100, (goal.current / goal.target) * 100) : 0;
  const pacePercent = goal.target > 0 ? Math.min(100, (expectedBy(goal, today) / goal.target) * 100) : 0;
  const status = statusLabel(paceStatus(goal, today), unit);

  const quarters = quarterTargets(goal, contributions, today);
  const months = monthTargets(goal, contributions, today);
  const week = currentWeekTarget(goal, contributions, today);
  const month = months.find((m) => m.state === "current");
  const quarter = quarters.find((q) => q.state === "current");

  // Recurring blocks still running, grouped by title → the weekdays they're on.
  const habits = new Map<string, Set<DayOfWeek>>();
  for (const block of linkedBlocks) {
    if (block.date || (block.ends_on && block.ends_on < today)) continue;
    if (!habits.has(block.title)) habits.set(block.title, new Set());
    habits.get(block.title)!.add(block.day_of_week);
  }

  const handleDelete = async () => {
    setDeleteError(null);
    const { error } = await createClient().from("goals").delete().eq("id", goal.id);
    if (error) setDeleteError(`Couldn't delete: ${error.message}`);
    else onDeleted(goal.id);
  };

  return (
    <Card className="rounded-3xl border-border/60 p-5 shadow-none">
      <div className="flex items-start gap-4">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${area.color}1f`, color: area.color }}
        >
          <AreaIcon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="font-bold">{goal.name}</h3>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", toneClasses[status.tone])}>
              {status.text}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{formatAmount(goal.current)}</span> of{" "}
            {formatAmount(goal.target)} {unit} · by {formatDay(goal.target_date)}
          </p>
        </div>

        <button
          type="button"
          aria-label={`Log progress for ${goal.name}`}
          onClick={() => setLogOpen(true)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 hover:bg-accent"
        >
          <Plus className="h-4 w-4" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${goal.name} options`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 hover:bg-accent"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Progress, with a marker where an even pace says you should be today. */}
      <div className="relative mt-4 h-2.5 rounded-full bg-secondary">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${percent}%`, backgroundColor: area.color }}
        />
        {pacePercent > 0 && pacePercent < 100 && (
          <div
            className="absolute -top-1 h-4.5 w-0.5 rounded-full bg-foreground/60"
            style={{ left: `${pacePercent}%` }}
            title={`Where an even pace puts you today: ${formatAmount(expectedBy(goal, today))} ${unit}`}
          />
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {[week, month, quarter].map((p) =>
          p ? <PeriodPill key={p.key} period={p} label={p === week ? "This week" : p === month ? "This month" : p.label} /> : null
        )}
      </div>

      {habits.size > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {[...habits].map(([title, days]) => (
            <span
              key={title}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/70 px-2.5 py-1 text-xs text-muted-foreground"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span className="font-medium text-foreground">{title}</span>
              {daysOfWeek.filter((d) => days.has(d)).join(", ")}
            </span>
          ))}
        </div>
      )}

      {deleteError && <p className="mt-3 text-sm text-destructive">{deleteError}</p>}

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} />
        {expanded ? "Hide breakdown" : "Quarterly & monthly breakdown"}
      </button>

      {expanded && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {quarters.map((q) => (
              <PeriodTile key={q.key} period={q} color={area.color} />
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
            {months.map((m) => (
              <PeriodTile key={m.key} period={m} color={area.color} compact />
            ))}
          </div>
        </div>
      )}

      <LifeGoalFormDialog open={editOpen} onOpenChange={setEditOpen} goal={goal} onSaved={onUpdated} />
      <LogContributionDialog
        open={logOpen}
        onOpenChange={setLogOpen}
        goal={goal}
        onLogged={(contribution) => {
          onUpdated({ ...goal, current: goal.current + contribution.amount });
          onLogged(contribution);
        }}
      />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete “${goal.name}”?`}
        description="Its logged progress is deleted too. Schedule blocks linked to it stay, just unlinked."
        onConfirm={handleDelete}
      />
    </Card>
  );
}

function PeriodPill({ period, label }: { period: PeriodTarget; label: string }) {
  const met = period.logged >= period.target && period.target > 0;
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 font-medium",
        met ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-secondary text-foreground/70"
      )}
    >
      {label}: {formatAmount(period.logged)} / {formatAmount(period.target)}
    </span>
  );
}

function PeriodTile({ period, color, compact }: { period: PeriodTarget; color: string; compact?: boolean }) {
  const ratio = period.target > 0 ? Math.min(1, period.logged / period.target) : period.logged > 0 ? 1 : 0;
  const short = period.state === "past" && period.logged < period.target;
  return (
    <div
      className={cn(
        "rounded-2xl border p-2.5",
        period.state === "current" ? "border-primary/40 bg-primary/5" : "border-border/60",
        period.state === "future" && "opacity-60"
      )}
    >
      <div className="flex items-baseline justify-between gap-1">
        <span className={cn("font-semibold", compact ? "text-xs" : "text-sm")}>{period.label}</span>
        {!compact && period.state === "current" && (
          <span className="text-[10px] font-medium uppercase tracking-wide text-primary">Now</span>
        )}
      </div>
      <p className={cn("mt-0.5 tabular-nums text-muted-foreground", compact ? "text-[11px]" : "text-xs")}>
        <span className={cn("font-semibold", short ? "text-amber-600 dark:text-amber-400" : "text-foreground")}>
          {formatAmount(period.logged)}
        </span>
        /{formatAmount(period.target)}
      </p>
      <div className="mt-1.5 h-1 rounded-full bg-secondary">
        <div className="h-full rounded-full" style={{ width: `${ratio * 100}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
