"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { goalColumns, type Goal } from "@/lib/goals-data";
import {
  defaultGoalRange,
  lifeAreaByKey,
  lifeAreas,
  lifeGoalTemplates,
  type LifeArea,
  type LifeGoal,
} from "@/lib/life-goals";
import { todayDateKey } from "@/lib/dates";

type Draft = { area: LifeArea; name: string; unit: string; target: number | "" };

export function LifeGoalFormDialog({
  open,
  onOpenChange,
  goal,
  initialArea,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: LifeGoal;
  /** Preselects the area when adding from an area section. */
  initialArea?: LifeArea;
  onSaved: (goal: Goal) => void;
}) {
  const isEdit = Boolean(goal);
  const blank = React.useCallback(
    (): Draft =>
      goal
        ? { area: goal.area, name: goal.name, unit: goal.unit ?? "", target: goal.target }
        : { area: initialArea ?? "health", name: "", unit: "", target: "" },
    [goal, initialArea]
  );
  const [draft, setDraft] = React.useState<Draft>(blank);
  // Bumped when a template is picked, so the uncontrolled inputs remount with its values.
  const [formKey, setFormKey] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the form to the target goal (or a blank one) each time this dialog opens
      setDraft(blank());
      setFormKey((k) => k + 1);
      setError(null);
    }
  }, [open, blank]);

  const range = defaultGoalRange(todayDateKey());
  const templates = lifeGoalTemplates.filter((t) => t.area === draft.area);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name")).trim();
    const unit = String(formData.get("unit") || "").trim();
    const target = Number(formData.get("target"));
    const current = Number(formData.get("current") || 0);
    const startDate = String(formData.get("start_date"));
    const targetDate = String(formData.get("target_date"));

    if (!unit) return setError("Enter what you're counting (e.g. books, sessions, km).");
    if (!(target > 0)) return setError("The target must be more than zero.");
    if (startDate >= targetDate) return setError("The end date must be after the start date.");

    const fields = {
      name,
      unit,
      target,
      current,
      kind: "count",
      area: draft.area,
      category: lifeAreaByKey[draft.area].label,
      start_date: startDate,
      target_date: targetDate,
    };

    setLoading(true);
    try {
      const supabase = createClient();
      if (goal) {
        const { data, error: updateError } = await supabase
          .from("goals")
          .update(fields)
          .eq("id", goal.id)
          .select(goalColumns)
          .single();
        if (updateError || !data) throw new Error(updateError?.message ?? "Couldn't save that goal.");
        onSaved(data as Goal);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("You need to be signed in to add a goal.");
        const { data, error: insertError } = await supabase
          .from("goals")
          .insert({ ...fields, user_id: user.id })
          .select(goalColumns)
          .single();
        if (insertError || !data) throw new Error(insertError?.message ?? "Couldn't save that goal.");
        onSaved(data as Goal);
      }
      onOpenChange(false);
    } catch (err) {
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit goal" : "New life goal"}</DialogTitle>
          <DialogDescription>
            Make it measurable. Quarterly, monthly and weekly targets are worked out for you.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label>Area of life</Label>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1 sm:grid-cols-4">
            {lifeAreas.map((area) => (
              <button
                key={area.key}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, area: area.key }))}
                className={cn(
                  "rounded-xl py-1.5 text-sm font-medium transition-colors",
                  draft.area === area.key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {area.label}
              </button>
            ))}
          </div>
        </div>

        {!isEdit && templates.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">Start from an idea</p>
            <div className="flex flex-wrap gap-1.5">
              {templates.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => {
                    setDraft({ area: t.area, name: t.name, unit: t.unit, target: t.target });
                    setFormKey((k) => k + 1);
                  }}
                  className="rounded-full border border-border px-3 py-1 text-xs font-medium hover:bg-accent"
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <form key={formKey} onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="life-goal-name">Goal</Label>
            <Input
              id="life-goal-name"
              name="name"
              defaultValue={draft.name}
              placeholder="e.g. Read 24 books"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="life-goal-target">Target</Label>
              <Input
                id="life-goal-target"
                name="target"
                type="number"
                min="0"
                step="any"
                defaultValue={draft.target}
                placeholder="24"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="life-goal-unit">Counted in</Label>
              <Input
                id="life-goal-unit"
                name="unit"
                defaultValue={draft.unit}
                placeholder="books, sessions, km"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="life-goal-start">Starts</Label>
              <Input
                id="life-goal-start"
                name="start_date"
                type="date"
                defaultValue={goal?.start_date ?? range.start}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="life-goal-end">Ends</Label>
              <Input
                id="life-goal-end"
                name="target_date"
                type="date"
                defaultValue={goal?.target_date ?? range.end}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="life-goal-current">Already done</Label>
            <Input
              id="life-goal-current"
              name="current"
              type="number"
              min="0"
              step="any"
              defaultValue={goal?.current ?? 0}
            />
            <p className="text-xs text-muted-foreground">
              Progress logged from here on — or from schedule blocks linked to this goal — adds to it.
            </p>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : isEdit ? "Save changes" : "Add goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
