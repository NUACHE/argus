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
import { cn } from "@/lib/utils";
import {
  dayLabels,
  dayOfWeekFor,
  daysOfWeek,
  scheduleItemColumns,
  startOfWeek,
  suggestedScheduleCategories,
  todayDateKey,
  type DateKey,
  type DayOfWeek,
  type ScheduleItem,
} from "@/lib/schedule-data";

type Repeat = "weekly" | "once";

type ScheduleItemFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The date being viewed — prefills the day (weekly) or the date (one-off). */
  date: DateKey;
  item?: ScheduleItem;
  onSaved: (item: ScheduleItem) => void;
};

export function ScheduleItemFormDialog({
  open,
  onOpenChange,
  date,
  item,
  onSaved,
}: ScheduleItemFormDialogProps) {
  const isEdit = Boolean(item);
  const initialRepeat: Repeat = item ? (item.date ? "once" : "weekly") : "weekly";
  const [repeat, setRepeat] = React.useState<Repeat>(initialRepeat);
  const [dayOfWeek, setDayOfWeek] = React.useState<DayOfWeek>(item?.day_of_week ?? dayOfWeekFor(date));
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the pickers to the target item (or the date being viewed) each time this dialog opens
      setDayOfWeek(item?.day_of_week ?? dayOfWeekFor(date));
      setRepeat(item ? (item.date ? "once" : "weekly") : "weekly");
      setError(null);
    }
  }, [open, item, date]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get("title"));
    const sub = String(formData.get("sub") || "").trim() || null;
    const category = String(formData.get("category") || "").trim() || "Life";
    const startTime = String(formData.get("start_time"));
    const endTime = String(formData.get("end_time"));
    const onceDate = String(formData.get("once_date") || "");

    if (startTime >= endTime) {
      setError("End time must be after start time.");
      return;
    }
    if (repeat === "once" && !onceDate) {
      setError("Pick the date this block happens on.");
      return;
    }

    const when =
      repeat === "once"
        ? { date: onceDate, day_of_week: dayOfWeekFor(onceDate) }
        : { day_of_week: dayOfWeek };

    setLoading(true);
    try {
      const supabase = createClient();

      if (isEdit && item) {
        const { data, error: updateError } = await supabase
          .from("schedule_items")
          .update({
            ...when,
            start_time: startTime,
            end_time: endTime,
            title,
            sub,
            category,
          })
          .eq("id", item.id)
          .select(scheduleItemColumns)
          .single();

        if (updateError || !data) {
          setError(updateError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as ScheduleItem);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError("You need to be signed in to add a schedule block.");
          return;
        }

        const { data, error: insertError } = await supabase
          .from("schedule_items")
          .insert({
            user_id: user.id,
            ...when,
            // A new weekly block starts from the week being viewed (or
            // today, if that's earlier), so it doesn't appear in past weeks
            // as if it had been skipped.
            ...(repeat === "weekly" ? { starts_on: minDate(startOfWeek(date), todayDateKey()) } : {}),
            start_time: startTime,
            end_time: endTime,
            title,
            sub,
            category,
          })
          .select(scheduleItemColumns)
          .single();

        if (insertError || !data) {
          setError(insertError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as ScheduleItem);
        form.reset();
      }

      onOpenChange(false);
    } catch (err) {
      console.error("Save schedule item failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit block" : "Add block"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? item?.date
                ? "Update this one-off block."
                : "Changes apply to every week this block repeats."
              : "Add a recurring weekly block, or one for a single date."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              defaultValue={item?.title}
              placeholder="e.g. MSc Project"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sub">Details (optional)</Label>
            <Input id="sub" name="sub" defaultValue={item?.sub ?? ""} placeholder="e.g. Coding & review" />
          </div>

          {!isEdit && (
            <div className="flex gap-1 rounded-full bg-secondary p-1">
              {(
                [
                  ["weekly", "Repeats weekly"],
                  ["once", "This date only"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRepeat(value)}
                  className={cn(
                    "flex-1 rounded-full py-1.5 text-sm font-medium transition-colors",
                    repeat === value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {repeat === "weekly" ? (
              <div className="space-y-1.5">
                <Label>Every</Label>
                <Select value={dayOfWeek} onValueChange={(v) => setDayOfWeek(v as DayOfWeek)}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {daysOfWeek.map((d) => (
                      <SelectItem key={d} value={d}>
                        {dayLabels[d]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="once_date">Date</Label>
                <Input
                  id="once_date"
                  name="once_date"
                  type="date"
                  defaultValue={item?.date ?? date}
                  required
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                name="category"
                list="schedule-category-suggestions"
                defaultValue={item?.category}
                placeholder="e.g. Work"
                required
              />
              <datalist id="schedule-category-suggestions">
                {suggestedScheduleCategories.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="start_time">Start time</Label>
              <Input
                id="start_time"
                name="start_time"
                type="time"
                defaultValue={item?.start_time.slice(0, 5)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end_time">End time</Label>
              <Input
                id="end_time"
                name="end_time"
                type="time"
                defaultValue={item?.end_time.slice(0, 5)}
                required
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : isEdit ? "Save changes" : "Add block"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function minDate(a: DateKey, b: DateKey) {
  return a < b ? a : b;
}
