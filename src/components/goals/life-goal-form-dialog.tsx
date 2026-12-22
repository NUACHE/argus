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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { DISPLAY_CURRENCY } from "@/lib/currency";
import { todayDateKey } from "@/lib/dates";
import {
  goalColumns,
  type Goal,
  type GoalKind,
  type GoalPriority,
  type GoalStatus,
} from "@/lib/goals-data";
import {
  defaultGoalRange,
  lifeAreaByKey,
  lifeAreas,
  lifeGoalTemplates,
  type LifeArea,
  type LifeGoal,
} from "@/lib/life-goals";

type Draft = {
  area: LifeArea;
  kind: GoalKind;
  name: string;
  unit: string;
  target: number | "";
};

const kindOptions: { value: GoalKind; label: string; hint: string }[] = [
  { value: "count", label: "A number", hint: "Books, sessions, events — split into weekly and monthly targets" },
  { value: "milestones", label: "Milestones", hint: "For goals that aren't a number — progress is the checklist" },
  { value: "money", label: "Money", hint: `An amount in ${DISPLAY_CURRENCY}, paced monthly` },
];

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex gap-1 rounded-full bg-secondary p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-full py-1.5 text-sm font-medium transition-colors",
            value === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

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
        ? { area: goal.area, kind: goal.kind, name: goal.name, unit: goal.unit ?? "", target: goal.target }
        : { area: initialArea ?? "health", kind: "count", name: "", unit: "", target: "" },
    [goal, initialArea]
  );
  const [draft, setDraft] = React.useState<Draft>(blank);
  const [priority, setPriority] = React.useState<GoalPriority>(goal?.priority ?? "medium");
  const [status, setStatus] = React.useState<GoalStatus>(goal?.status ?? "active");
  // Bumped when a template is picked, so the uncontrolled inputs remount with its values.
  const [formKey, setFormKey] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the form to the target goal (or a blank one) each time this dialog opens
      setDraft(blank());
      setPriority(goal?.priority ?? "medium");
      setStatus(goal?.status ?? "active");
      setFormKey((k) => k + 1);
      setError(null);
    }
  }, [open, blank, goal]);

  const range = defaultGoalRange(todayDateKey());
  const templates = lifeGoalTemplates.filter((t) => t.area === draft.area);
  const kind = draft.kind;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name")).trim();
    const description = String(formData.get("description") || "").trim() || null;
    const notes = String(formData.get("notes") || "").trim() || null;
    const unit = kind === "count" ? String(formData.get("unit") || "").trim() : null;
    // Milestone goals measure the checklist; target/current are unused there.
    const target = kind === "milestones" ? 1 : Number(formData.get("target"));
    const current = kind === "milestones" ? 0 : Number(formData.get("current") || 0);
    const startDate = String(formData.get("start_date"));
    const targetDate = String(formData.get("target_date"));

    if (kind === "count" && !unit) return setError("Enter what you're counting (e.g. books, sessions).");
    if (kind !== "milestones" && !(target > 0)) return setError("The target must be more than zero.");
    if (startDate >= targetDate) return setError("The end date must be after the start date.");

    const fields = {
      name,
      description,
      notes,
      unit,
      target,
      current,
      kind,
      priority,
      status,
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
          <DialogTitle>{isEdit ? "Edit goal" : "New goal"}</DialogTitle>
          <DialogDescription>
            Make it measurable. Weekly, monthly and quarterly targets are worked out for you.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Life area</Label>
            <Select value={draft.area} onValueChange={(v) => setDraft((d) => ({ ...d, area: v as LifeArea }))}>
              <SelectTrigger className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {lifeAreas.map((a) => (
                  <SelectItem key={a.key} value={a.key}>
                    {a.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as GoalPriority)}>
              <SelectTrigger className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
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
                    setDraft({ area: t.area, kind: t.kind, name: t.name, unit: t.unit ?? "", target: t.target ?? "" });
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

        <div className="space-y-1.5">
          <Label>Measured as</Label>
          <Segmented
            value={kind}
            options={kindOptions}
            onChange={(value) => setDraft((d) => ({ ...d, kind: value }))}
          />
          <p className="text-xs text-muted-foreground">{kindOptions.find((o) => o.value === kind)?.hint}</p>
        </div>

        <form key={formKey} onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal-name">Goal</Label>
            <Input id="goal-name" name="name" defaultValue={draft.name} placeholder="e.g. Read 12 books" required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-description">Description (optional)</Label>
            <Textarea
              id="goal-description"
              name="description"
              rows={2}
              defaultValue={goal?.description ?? ""}
              placeholder="Why it matters, or what counts"
            />
          </div>

          {kind !== "milestones" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="goal-target">Target{kind === "money" ? ` (${DISPLAY_CURRENCY})` : ""}</Label>
                <Input
                  id="goal-target"
                  name="target"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={draft.target}
                  placeholder={kind === "money" ? "72000" : "12"}
                  required
                />
              </div>
              {kind === "count" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="goal-unit">Counted in</Label>
                  <Input
                    id="goal-unit"
                    name="unit"
                    defaultValue={draft.unit}
                    placeholder="books, sessions, events"
                    required
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="goal-current">Already saved</Label>
                  <Input id="goal-current" name="current" type="number" min="0" step="any" defaultValue={goal?.current ?? 0} />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="goal-start">Starts</Label>
              <Input id="goal-start" name="start_date" type="date" defaultValue={goal?.start_date ?? range.start} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="goal-end">Target date</Label>
              <Input id="goal-end" name="target_date" type="date" defaultValue={goal?.target_date ?? range.end} required />
            </div>
          </div>

          {kind === "count" && (
            <div className="space-y-1.5">
              <Label htmlFor="goal-current-count">Already done</Label>
              <Input id="goal-current-count" name="current" type="number" min="0" step="any" defaultValue={goal?.current ?? 0} />
            </div>
          )}

          {kind === "milestones" && (
            <p className="rounded-2xl bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
              After saving, add the milestones on the goal&apos;s card, e.g. &ldquo;Q1: choose guitar or keyboard&rdquo;.
            </p>
          )}

          {isEdit && (
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Segmented
                value={status}
                options={[
                  { value: "active", label: "Active" },
                  { value: "paused", label: "Paused" },
                  { value: "completed", label: "Done" },
                  { value: "dropped", label: "Dropped" },
                ]}
                onChange={setStatus}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="goal-notes">Notes & reflections (optional)</Label>
            <Textarea id="goal-notes" name="notes" rows={2} defaultValue={goal?.notes ?? ""} />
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
