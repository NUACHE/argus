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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { categoryOptions } from "@/lib/categories";
import { DISPLAY_CURRENCY } from "@/lib/currency";
import type { BudgetCategoryRow } from "@/lib/budget-data";

type BudgetFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget?: BudgetCategoryRow;
  existingNames: string[];
  onSaved: (budget: BudgetCategoryRow) => void;
};

export function BudgetFormDialog({
  open,
  onOpenChange,
  budget,
  existingNames,
  onSaved,
}: BudgetFormDialogProps) {
  const isEdit = Boolean(budget);
  const [category, setCategory] = React.useState(budget?.name ?? categoryOptions[0]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the category picker to the target budget each time this dialog opens
      setCategory(budget?.name ?? categoryOptions[0]);
      setError(null);
    }
  }, [open, budget]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const monthlyLimit = Number(formData.get("monthly_limit"));
    const description = String(formData.get("description") || "").trim() || null;

    const isDuplicate =
      !isEdit && existingNames.some((name) => name.toLowerCase() === category.toLowerCase());
    if (isDuplicate) {
      setError("You already have a budget for this category — edit it instead.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isEdit && budget) {
        const { data, error: updateError } = await supabase
          .from("budget_categories")
          .update({ name: category, description, monthly_limit: monthlyLimit })
          .eq("id", budget.id)
          .select()
          .single();

        if (updateError || !data) {
          setError(updateError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as BudgetCategoryRow);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError("You need to be signed in to add a budget.");
          return;
        }

        const { data, error: insertError } = await supabase
          .from("budget_categories")
          .insert({ user_id: user.id, name: category, description, monthly_limit: monthlyLimit })
          .select()
          .single();

        if (insertError || !data) {
          setError(insertError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as BudgetCategoryRow);
        form.reset();
      }

      onOpenChange(false);
    } catch (err) {
      console.error("Save budget failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit budget" : "Add budget"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this category's monthly limit."
              : "Set a monthly spending limit for a category."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="description">Name (optional)</Label>
            <Input
              id="description"
              name="description"
              defaultValue={budget?.description ?? ""}
              placeholder="e.g. Weekend groceries"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="monthly_limit">Monthly limit ({DISPLAY_CURRENCY})</Label>
            <Input
              id="monthly_limit"
              name="monthly_limit"
              type="number"
              min="0"
              step="0.01"
              defaultValue={budget?.monthly_limit}
              placeholder="0.00"
              required
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : isEdit ? "Save changes" : "Add budget"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
