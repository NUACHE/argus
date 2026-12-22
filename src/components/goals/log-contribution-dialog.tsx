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
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { DISPLAY_CURRENCY } from "@/lib/currency";
import { todayDateKey } from "@/lib/dates";
import type { Contribution, Goal } from "@/lib/goals-data";

type LogContributionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: Goal;
  onLogged: (contribution: Contribution) => void;
};

export function LogContributionDialog({
  open,
  onOpenChange,
  goal,
  onLogged,
}: LogContributionDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clears any error left over from the previous open, not a derivable render value
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const amount = Number(formData.get("amount"));
    const day = String(formData.get("date") || "");

    if (!amount || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You need to be signed in to log progress.");
        return;
      }

      const { data, error: rpcError } = await supabase.rpc("add_goal_contribution", {
        p_user_id: user.id,
        p_goal_id: goal.id,
        p_amount: amount,
        // Noon local time keeps the entry on the chosen day in any timezone.
        p_occurred_at: day ? new Date(`${day}T12:00:00`).toISOString() : new Date().toISOString(),
      });

      if (rpcError || !data) {
        setError(rpcError?.message ?? "Something went wrong. Please try again.");
        return;
      }

      onLogged(data as Contribution);
      onOpenChange(false);
      form.reset();
    } catch (err) {
      console.error("Log contribution failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  const unitLabel = goal.kind === "money" ? DISPLAY_CURRENCY : goal.unit;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Log progress</DialogTitle>
          <DialogDescription>Add to &quot;{goal.name}&quot;.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="amount">Amount {unitLabel ? `(${unitLabel})` : ""}</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              autoFocus
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contribution-date">Date</Label>
            <Input
              id="contribution-date"
              name="date"
              type="date"
              defaultValue={todayDateKey()}
              max={todayDateKey()}
              required
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Logging..." : "Log progress"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
