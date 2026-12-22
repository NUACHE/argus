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
import { DISPLAY_CURRENCY } from "@/lib/currency";
import { suggestedGoalCategories, type Goal, type GoalKind } from "@/lib/goals-data";

type GoalFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: Goal;
  onSaved: (goal: Goal) => void;
};

export function GoalFormDialog({ open, onOpenChange, goal, onSaved }: GoalFormDialogProps) {
  const isEdit = Boolean(goal);
  const [kind, setKind] = React.useState<GoalKind>(goal?.kind ?? "money");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the kind toggle to the target goal each time this dialog opens, not a derivable render value
      setKind(goal?.kind ?? "money");
      setError(null);
    }
  }, [open, goal]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name"));
    const category = String(formData.get("category") || "").trim() || "Other";
    const unit = kind === "count" ? String(formData.get("unit") || "").trim() || null : null;
    const target = Number(formData.get("target"));
    const current = Number(formData.get("current") || 0);
    const targetDate = String(formData.get("target_date"));

    if (kind === "count" && !unit) {
      setError("Enter a unit for this goal (e.g. books, km).");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isEdit && goal) {
        const { data, error: updateError } = await supabase
          .from("goals")
          .update({ name, category, kind, unit, target, current, target_date: targetDate })
          .eq("id", goal.id)
          .select()
          .single();

        if (updateError || !data) {
          setError(updateError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as Goal);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError("You need to be signed in to add a goal.");
          return;
        }

        const { data, error: insertError } = await supabase
          .from("goals")
          .insert({
            user_id: user.id,
            name,
            category,
            kind,
            unit,
            target,
            current,
            target_date: targetDate,
            // Savings goals sit in the Finance area of the life plan.
            area: "finance",
            start_date: new Date().toISOString().slice(0, 10),
          })
          .select()
          .single();

        if (insertError || !data) {
          setError(insertError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as Goal);
        form.reset();
      }

      onOpenChange(false);
    } catch (err) {
      console.error("Save goal failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit goal" : "Add goal"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the details for this goal." : "Set something new to work toward."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              defaultValue={goal?.name}
              placeholder="e.g. New laptop"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              name="category"
              list="goal-category-suggestions"
              defaultValue={goal?.category}
              placeholder="e.g. Tech, Business, Investment"
              required
            />
            <datalist id="goal-category-suggestions">
              {suggestedGoalCategories.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <Label>Goal type</Label>
            <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
              <button
                type="button"
                onClick={() => setKind("money")}
                className={cn(
                  "h-8 flex-1 rounded-full text-sm font-medium transition-colors",
                  kind === "money" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                )}
              >
                Savings ({DISPLAY_CURRENCY})
              </button>
              <button
                type="button"
                onClick={() => setKind("count")}
                className={cn(
                  "h-8 flex-1 rounded-full text-sm font-medium transition-colors",
                  kind === "count" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                )}
              >
                Count-based
              </button>
            </div>
          </div>

          {kind === "count" && (
            <div className="space-y-1.5">
              <Label htmlFor="unit">Unit</Label>
              <Input id="unit" name="unit" defaultValue={goal?.unit ?? ""} placeholder="e.g. books, km" required />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="current">Current progress</Label>
              <Input
                id="current"
                name="current"
                type="number"
                min="0"
                step="0.01"
                defaultValue={goal?.current ?? 0}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target">Target</Label>
              <Input
                id="target"
                name="target"
                type="number"
                min="0"
                step="0.01"
                defaultValue={goal?.target}
                placeholder="0"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="target_date">Target date</Label>
            <Input
              id="target_date"
              name="target_date"
              type="date"
              defaultValue={goal?.target_date}
              required
            />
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
