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
import { notifyRemindersChanged, unlockReminderSound } from "@/lib/reminder-sound";
import type { TodoItem } from "@/lib/todo-data";

function toLocalDatetimeInputValue(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ReminderDialog({
  open,
  onOpenChange,
  item,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: TodoItem;
  onSaved: (item: TodoItem) => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clears any error left over from the previous open
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    unlockReminderSound();

    const formData = new FormData(event.currentTarget);
    const raw = String(formData.get("remind_at") || "");
    const remindAt = raw ? new Date(raw).toISOString() : null;

    if (remindAt && new Date(remindAt).getTime() <= Date.now()) {
      setError("Pick a time in the future.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: updateError } = await supabase
        .from("todo_items")
        .update({ remind_at: remindAt, reminder_sent: false })
        .eq("id", item.id)
        .select()
        .single();

      if (updateError || !data) {
        setError(updateError?.message ?? "Something went wrong. Please try again.");
        return;
      }

      onSaved(data as TodoItem);
      notifyRemindersChanged();
      onOpenChange(false);
    } catch (err) {
      console.error("Save reminder failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  const clearReminder = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("todo_items")
        .update({ remind_at: null, reminder_sent: false })
        .eq("id", item.id)
        .select()
        .single();
      if (data) onSaved(data as TodoItem);
      notifyRemindersChanged();
      onOpenChange(false);
    } catch (err) {
      console.error("Clear reminder failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Remind me</DialogTitle>
          <DialogDescription>&quot;{item.title}&quot;</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="remind_at">Date &amp; time</Label>
            <Input
              id="remind_at"
              name="remind_at"
              type="datetime-local"
              defaultValue={toLocalDatetimeInputValue(item.remind_at)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter className="sm:justify-between">
            {item.remind_at ? (
              <Button type="button" variant="ghost" onClick={clearReminder} disabled={loading}>
                Remove reminder
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
