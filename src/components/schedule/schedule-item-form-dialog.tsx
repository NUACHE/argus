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
import {
  dayLabels,
  daysOfWeek,
  suggestedScheduleCategories,
  type DayOfWeek,
  type ScheduleItem,
} from "@/lib/schedule-data";

type ScheduleItemFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: DayOfWeek;
  item?: ScheduleItem;
  onSaved: (item: ScheduleItem) => void;
};

export function ScheduleItemFormDialog({
  open,
  onOpenChange,
  day,
  item,
  onSaved,
}: ScheduleItemFormDialogProps) {
  const isEdit = Boolean(item);
  const [dayOfWeek, setDayOfWeek] = React.useState<DayOfWeek>(item?.day_of_week ?? day);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the day picker to the target item (or the currently open tab) each time this dialog opens
      setDayOfWeek(item?.day_of_week ?? day);
      setError(null);
    }
  }, [open, item, day]);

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

    if (startTime >= endTime) {
      setError("End time must be after start time.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isEdit && item) {
        const { data, error: updateError } = await supabase
          .from("schedule_items")
          .update({
            day_of_week: dayOfWeek,
            start_time: startTime,
            end_time: endTime,
            title,
            sub,
            category,
          })
          .eq("id", item.id)
          .select()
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
            day_of_week: dayOfWeek,
            start_time: startTime,
            end_time: endTime,
            title,
            sub,
            category,
          })
          .select()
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
            {isEdit ? "Update this time block." : "Add a new block to your weekly schedule."}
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Day</Label>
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
