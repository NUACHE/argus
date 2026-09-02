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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { dayLabels, type DayNote, type DayOfWeek } from "@/lib/schedule-data";

type DayNoteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: DayOfWeek;
  currentNote: string;
  onSaved: (note: DayNote | null) => void;
};

export function DayNoteDialog({ open, onOpenChange, day, currentNote, onSaved }: DayNoteDialogProps) {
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

    const form = event.currentTarget;
    const formData = new FormData(form);
    const note = String(formData.get("note") || "").trim();

    setLoading(true);
    try {
      const supabase = createClient();

      if (!note) {
        await supabase.from("schedule_day_notes").delete().eq("day_of_week", day);
        onSaved(null);
        onOpenChange(false);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You need to be signed in to save a note.");
        return;
      }

      const { data, error: upsertError } = await supabase
        .from("schedule_day_notes")
        .upsert({ user_id: user.id, day_of_week: day, note }, { onConflict: "user_id,day_of_week" })
        .select()
        .single();

      if (upsertError || !data) {
        setError(upsertError?.message ?? "Something went wrong. Please try again.");
        return;
      }

      onSaved(data as DayNote);
      onOpenChange(false);
    } catch (err) {
      console.error("Save day note failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Note for {dayLabels[day]}</DialogTitle>
          <DialogDescription>Shown as a banner above this day&apos;s schedule.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              name="note"
              defaultValue={currentNote}
              placeholder="e.g. Project supervision 5-7pm is non-negotiable."
              rows={3}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : "Save note"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
