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
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { reschedule } from "@/lib/schedule-actions";
import { useScheduleData } from "@/components/schedule/schedule-context";
import { findFreeSlot, minutesOf } from "@/lib/schedule-load";
import { addDays, todayDateKey } from "@/lib/dates";
import { Sparkles } from "lucide-react";
import {
  formatDateShort,
  type DateKey,
  type ScheduleItem,
  type ScheduleLog,
} from "@/lib/schedule-data";

export function RescheduleDialog({
  open,
  onOpenChange,
  item,
  date,
  movedItem,
  onRescheduled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ScheduleItem;
  date: DateKey;
  /** The copy this occurrence was already moved to, if any — prefills the form. */
  movedItem: ScheduleItem | null;
  onRescheduled: (result: { moved: ScheduleItem; log: ScheduleLog }) => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const { items, logs } = useScheduleData();
  // A suggested slot replaces the form's defaults (the form remounts on change).
  const [suggested, setSuggested] = React.useState<{ date: string; start_time: string; end_time: string } | null>(null);

  const suggest = () => {
    const duration = minutesOf(item.end_time) - minutesOf(item.start_time);
    const today = todayDateKey();
    const from = date >= today ? addDays(date, 1) : today;
    const now = new Date();
    const slot = findFreeSlot({
      items: items.filter((i) => i.id !== item.id && i.id !== movedItem?.id),
      logs,
      fromDate: from,
      durationMinutes: duration,
      earliestToday: from === today ? `${String(now.getHours() + 1).padStart(2, "0")}:00` : undefined,
    });
    if (slot) {
      setSuggested(slot);
      setError(null);
    } else {
      setError("No free gap that long in the next two weeks.");
    }
  };

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clears any error / suggestion left over from the previous open
      setError(null);
      setSuggested(null);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const target = {
      date: String(formData.get("date")),
      start_time: String(formData.get("start_time")),
      end_time: String(formData.get("end_time")),
    };

    if (target.start_time >= target.end_time) {
      setError("End time must be after start time.");
      return;
    }
    if (target.date === date && `${target.start_time}:00` === item.start_time) {
      setError("Pick a different date or time.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      onRescheduled(await reschedule(item, date, target, movedItem?.id ?? null));
      onOpenChange(false);
    } catch (err) {
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  const source = movedItem ?? item;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule “{item.title}”</DialogTitle>
          <DialogDescription>
            Moves only the {formatDateShort(date)} occurrence. The rest of the week stays as it is.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={suggest}
          className="flex items-center gap-1.5 self-start rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Suggest the next free slot
        </button>

        <form
          key={suggested ? `${suggested.date}-${suggested.start_time}` : "default"}
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="reschedule-date">New date</Label>
            <Input
              id="reschedule-date"
              name="date"
              type="date"
              defaultValue={suggested?.date ?? movedItem?.date ?? date}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="reschedule-start">Start time</Label>
              <Input
                id="reschedule-start"
                name="start_time"
                type="time"
                defaultValue={suggested?.start_time ?? source.start_time.slice(0, 5)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reschedule-end">End time</Label>
              <Input
                id="reschedule-end"
                name="end_time"
                type="time"
                defaultValue={suggested?.end_time ?? source.end_time.slice(0, 5)}
                required
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : "Reschedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
