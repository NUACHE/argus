"use client";

import * as React from "react";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { GoalFormDialog } from "@/components/goals/goal-form-dialog";
import { LogContributionDialog } from "@/components/goals/log-contribution-dialog";
import { createClient } from "@/lib/supabase/client";
import {
  colorForGoalCategory,
  formatCountdown,
  formatGoalAmount,
  iconForGoalCategory,
  goalPercent,
  signedAmount,
  type Contribution,
  type Goal,
} from "@/lib/goals-data";

export function GoalRow({
  goal,
  onUpdated,
  onDeleted,
  onLogged,
}: {
  goal: Goal;
  onUpdated: (goal: Goal) => void;
  onDeleted: (id: string) => void;
  onLogged: (contribution: Contribution) => void;
}) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [logOpen, setLogOpen] = React.useState(false);
  const { id, name, category, kind, unit, target, current, target_date } = goal;
  const percent = goalPercent({ target, current });
  const color = colorForGoalCategory(category);
  const Icon = iconForGoalCategory(category);

  const handleDelete = async () => {
    onDeleted(id);
    try {
      const supabase = createClient();
      await supabase.from("goals").delete().eq("id", id);
    } catch {
      // Supabase isn't configured — the row is already removed locally.
    }
  };

  return (
    <Card className="rounded-3xl border-border/60 p-5 shadow-none">
      <div className="flex flex-wrap items-center gap-5">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${color}1f`, color }}
        >
          {/* eslint-disable-next-line react-hooks/static-components -- Icon is a stable, module-level component from a lookup table, not one created during render */}
          <Icon className="h-5 w-5" />
        </span>

        <div className="w-36 shrink-0">
          <h3 className="font-bold">{name}</h3>
          <p className="text-xs text-muted-foreground">{category}</p>
        </div>

        <div className="min-w-45 flex-1">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {formatGoalAmount({ kind, unit }, current)} of {formatGoalAmount({ kind, unit }, target)}
            </span>
            <span className="font-semibold">{percent}%</span>
          </div>
          <Progress value={percent} className="h-2" />
        </div>

        <div className="w-28 shrink-0 text-right">
          <p className="text-sm font-semibold">{formatGoalAmount({ kind, unit }, target)}</p>
          <p className="text-xs text-muted-foreground">target</p>
        </div>

        <span className="shrink-0 whitespace-nowrap rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground/70">
          {formatCountdown(target_date, percent)}
        </span>

        <button
          type="button"
          aria-label={`Log progress for ${name}`}
          onClick={() => setLogOpen(true)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 hover:bg-accent"
        >
          <Plus className="h-4 w-4" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${name} options`}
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
            <DropdownMenuItem variant="destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <GoalFormDialog open={editOpen} onOpenChange={setEditOpen} goal={goal} onSaved={onUpdated} />
      <LogContributionDialog
        open={logOpen}
        onOpenChange={setLogOpen}
        goal={goal}
        onLogged={(contribution) => {
          onUpdated({ ...goal, current: goal.current + signedAmount(contribution) });
          onLogged(contribution);
        }}
      />
    </Card>
  );
}
