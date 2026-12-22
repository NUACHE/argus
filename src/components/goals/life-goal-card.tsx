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
import { MilestoneList } from "@/components/goals/milestone-list";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { DISPLAY_CURRENCY, formatCurrency } from "@/lib/currency";
import { daysOfWeek, fromDateKey, type DateKey, type DayOfWeek } from "@/lib/dates";
import { signedAmount, type Contribution, type Goal, type Milestone } from "@/lib/goals-data";
import {
  currentWeekTarget,
  expectedBy,
  formatAmount,
  lifeAreaByKey,
  monthTargets,
  paceStatus,
  quarterTargets,
  sumByType,
  withMilestoneProgress,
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

function statusLabel(status: PaceStatus, describe: (value: number) => string, kind: Goal["kind"]) {
  switch (status.kind) {
    case "paused":
      return { text: "Paused", tone: "neutral" as const };
    case "dropped":
      return { text: "Dropped", tone: "neutral" as const };
    case "done":
      return { text: "Completed", tone: "good" as const };
    case "not-started":
      return { text: `Starts ${formatDay(status.startsOn)}`, tone: "neutral" as const };
    case "on-track":
      return status.ahead > 0
        ? { text: `Ahead by ${describe(status.ahead)}`, tone: "good" as const }
        : { text: "On track", tone: "good" as const };
    case "behind":
      return kind === "milestones"
        ? { text: `${status.by} overdue`, tone: "bad" as const }
        : { text: `Behind by ${describe(status.by)}`, tone: "bad" as const };
    case "ended":
      return { text: `Ended ${describe(status.short)} short`, tone: "bad" as const };
  }
}

const toneClasses = {
  good: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  bad: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  neutral: "bg-secondary text-foreground/70",
};

export function LifeGoalCard({
  goal: rawGoal,
  contributions,
  milestones,
  linkedBlocks,
  today,
  onUpdated,
  onDeleted,
  onLogged,
  onMilestonesChange,
}: {
  goal: LifeGoal;
  contributions: Contribution[];
  /** This goal's milestones. */
  milestones: Milestone[];
  linkedBlocks: LinkedBlock[];
  today: DateKey;
  onUpdated: (goal: Goal) => void;
  onDeleted: (id: string) => void;
  onLogged: (contribution: Contribution) => void;
  onMilestonesChange: (goalId: string, milestones: Milestone[]) => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [logOpen, setLogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const goal = withMilestoneProgress(rawGoal, milestones);
  const area = lifeAreaByKey[goal.area];
  const AreaIcon = area.icon;
  const isMoney = goal.kind === "money";
  const isMilestones = goal.kind === "milestones";
  const inactive = goal.status === "paused" || goal.status === "dropped";

  const describe = (value: number) =>
    isMoney ? formatCurrency(value, DISPLAY_CURRENCY) : `${formatAmount(value)} ${goal.unit ?? ""}`.trim();

  const percent = goal.target > 0 ? Math.min(100, (goal.current / goal.target) * 100) : 0;
  const pacePercent =
    !isMilestones && goal.target > 0 ? Math.min(100, (expectedBy(goal, today) / goal.target) * 100) : 0;
  const status = statusLabel(paceStatus(goal, today, milestones), describe, goal.kind);

  const quarters = isMilestones ? [] : quarterTargets(goal, contributions, today);
  const months = isMilestones ? [] : monthTargets(goal, contributions, today);
  const week = isMilestones || isMoney ? null : currentWeekTarget(goal, contributions, today);
  const month = months.find((m) => m.state === "current");
  const quarter = quarters.find((q) => q.state === "current");
  const moneyTotals = isMoney ? sumByType(contributions, goal.id, goal.start_date, goal.target_date) : null;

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
    <Card className={cn("rounded-3xl border-border/60 p-5 shadow-none", inactive && "opacity-60")}>
      <div className="flex items-start gap-4">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${area.color}1f`, color: area.color }}
        >
          <AreaIcon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-bold">{goal.name}</h3>
            {goal.priority === "high" && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                High priority
              </span>
            )}
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", toneClasses[status.tone])}>
              {status.text}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isMilestones ? (
              <>
                <span className="font-semibold text-foreground">{goal.current}</span> of {goal.target} milestones
              </>
            ) : (
              <>
                <span className="font-semibold text-foreground">{describe(goal.current)}</span> of {describe(goal.target)}
              </>
            )}{" "}
            · by {formatDay(goal.target_date)}
          </p>
          {goal.description && <p className="mt-1 text-sm text-foreground/80">{goal.description}</p>}
        </div>

        {!isMilestones && (
          <button
            type="button"
            aria-label={`Log progress for ${goal.name}`}
            onClick={() => setLogOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 hover:bg-accent"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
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
        <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: area.color }} />
        {pacePercent > 0 && pacePercent < 100 && (
          <div
            className="absolute -top-1 h-4.5 w-0.5 rounded-full bg-foreground/60"
            style={{ left: `${pacePercent}%` }}
            title={`Where an even pace puts you today: ${describe(expectedBy(goal, today))}`}
          />
        )}
      </div>

      {!isMilestones && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {isMoney && month ? (
            <PeriodPill period={month} label="This month" format={describe} money />
          ) : (
            [week, month, quarter].map((p) =>
              p ? (
                <PeriodPill
                  key={p.key}
                  period={p}
                  format={(v) => formatAmount(v)}
                  label={p === week ? "This week" : p === month ? "This month" : p.label}
                />
              ) : null
            )
          )}
          {moneyTotals && moneyTotals.return > 0 && (
            <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-foreground/70">
              Returns: {describe(moneyTotals.return)}
            </span>
          )}
          {moneyTotals && moneyTotals.withdrawal > 0 && (
            <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-foreground/70">
              Withdrawn: {describe(moneyTotals.withdrawal)}
            </span>
          )}
        </div>
      )}

      {isMilestones && (
        <div className="mt-4">
          <MilestoneList
            goalId={goal.id}
            milestones={milestones}
            today={today}
            onChange={(next) => onMilestonesChange(goal.id, next)}
          />
        </div>
      )}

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
        {expanded
          ? "Hide details"
          : isMilestones
            ? "Notes"
            : `Breakdown, ${milestones.length ? `${milestones.length} milestones` : "milestones"} & notes`}
      </button>

      {expanded && (
        <div className="mt-3 space-y-4">
          {!isMilestones && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {quarters.map((q) => (
                  <PeriodTile key={q.key} period={q} color={area.color} format={describe} />
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
                {months.map((m) => (
                  <PeriodTile key={m.key} period={m} color={area.color} format={(v) => formatAmount(v)} compact />
                ))}
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Milestones</p>
                <MilestoneList
                  goalId={goal.id}
                  milestones={milestones}
                  today={today}
                  onChange={(next) => onMilestonesChange(goal.id, next)}
                />
              </div>
            </>
          )}
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Notes & reflections
            </p>
            {goal.notes ? (
              <p className="whitespace-pre-line text-sm text-foreground/80">{goal.notes}</p>
            ) : (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Add a note…
              </button>
            )}
          </div>
        </div>
      )}

      <LifeGoalFormDialog open={editOpen} onOpenChange={setEditOpen} goal={rawGoal} onSaved={onUpdated} />
      <LogContributionDialog
        open={logOpen}
        onOpenChange={setLogOpen}
        goal={goal}
        onLogged={(contribution) => {
          onUpdated({ ...rawGoal, current: rawGoal.current + signedAmount(contribution) });
          onLogged(contribution);
        }}
      />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete “${goal.name}”?`}
        description="Its logged progress and milestones are deleted too. Schedule blocks linked to it stay, just unlinked."
        onConfirm={handleDelete}
      />
    </Card>
  );
}

function PeriodPill({
  period,
  label,
  format,
  money,
}: {
  period: PeriodTarget;
  label: string;
  format: (value: number) => string;
  /** Money reads "planned X · actual Y" rather than "Y / X". */
  money?: boolean;
}) {
  const met = period.logged >= period.target && period.target > 0;
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 font-medium",
        met ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-secondary text-foreground/70"
      )}
    >
      {money
        ? `${label}: planned ${format(period.target)} · actual ${format(period.logged)}`
        : `${label}: ${format(period.logged)} / ${format(period.target)}`}
    </span>
  );
}

function PeriodTile({
  period,
  color,
  format,
  compact,
}: {
  period: PeriodTarget;
  color: string;
  format: (value: number) => string;
  compact?: boolean;
}) {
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
      <p className={cn("mt-0.5 truncate tabular-nums text-muted-foreground", compact ? "text-[11px]" : "text-xs")}>
        <span className={cn("font-semibold", short ? "text-amber-600 dark:text-amber-400" : "text-foreground")}>
          {format(period.logged)}
        </span>
        /{format(period.target)}
      </p>
      <div className="mt-1.5 h-1 rounded-full bg-secondary">
        <div className="h-full rounded-full" style={{ width: `${ratio * 100}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
