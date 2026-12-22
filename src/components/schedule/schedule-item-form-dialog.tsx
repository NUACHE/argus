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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DISPLAY_CURRENCY } from "@/lib/currency";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { cn } from "@/lib/utils";
import { useGoalOptions } from "@/components/schedule/goal-options-context";
import { useScheduleData } from "@/components/schedule/schedule-context";
import { clashesWith } from "@/lib/schedule-load";
import {
  addDays,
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

const NO_GOAL = "none";

type ScheduleItemFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The date being viewed — prefills the day (weekly) or the date (one-off). */
  date: DateKey;
  item?: ScheduleItem;
  /** Prefills a new block (e.g. "Schedule it" from the goals panel). */
  preset?: SchedulePreset;
  onSaved: (item: ScheduleItem) => void;
};

export type SchedulePreset = { title: string; category: string; goalId: string };

export function ScheduleItemFormDialog({
  open,
  onOpenChange,
  date,
  item,
  preset,
  onSaved,
}: ScheduleItemFormDialogProps) {
  const isEdit = Boolean(item);
  const initialRepeat: Repeat = item ? (item.date ? "once" : "weekly") : "weekly";
  const [repeat, setRepeat] = React.useState<Repeat>(initialRepeat);
  const [dayOfWeek, setDayOfWeek] = React.useState<DayOfWeek>(item?.day_of_week ?? dayOfWeekFor(date));
  const goalOptions = useGoalOptions();
  const [goalId, setGoalId] = React.useState<string>(item?.goal_id ?? preset?.goalId ?? NO_GOAL);
  const lifeOptions = goalOptions.filter((g) => g.area);
  const moneyOptions = goalOptions.filter((g) => !g.area);
  const selectedGoal = goalOptions.find((g) => g.id === goalId) ?? null;
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [flexible, setFlexible] = React.useState(item?.is_flexible ?? false);
  const { items: scheduleItems } = useScheduleData();
  // Set when a save would clash with other blocks; saving the same time again confirms.
  const [clash, setClash] = React.useState<{ key: string; message: string } | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the pickers to the target item (or the date being viewed) each time this dialog opens
      setFlexible(item?.is_flexible ?? false);
      setClash(null);
      setDayOfWeek(item?.day_of_week ?? dayOfWeekFor(date));
      setRepeat(item ? (item.date ? "once" : "weekly") : "weekly");
      setGoalId(item?.goal_id ?? preset?.goalId ?? NO_GOAL);
      setError(null);
    }
  }, [open, item, date, preset]);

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
    const linkedGoal = goalId === NO_GOAL ? null : goalId;
    const goalAmount = linkedGoal ? Number(formData.get("goal_amount") || 1) : 1;

    if (startTime >= endTime) {
      setError("End time must be after start time.");
      return;
    }
    if (linkedGoal && !(goalAmount > 0)) {
      setError("The amount added to the goal must be more than zero.");
      return;
    }
    if (repeat === "once" && !onceDate) {
      setError("Pick the date this block happens on.");
      return;
    }

    // Clash check: the one-off's date, or this weekday in the week being viewed.
    const checkDate =
      repeat === "once" ? onceDate : addDays(startOfWeek(date), daysOfWeek.indexOf(dayOfWeek));
    const clashing = clashesWith(scheduleItems, {
      id: item?.id,
      date: checkDate,
      start_time: `${startTime}:00`,
      end_time: `${endTime}:00`,
    });
    const clashKey = `${checkDate}|${startTime}|${endTime}`;
    if (clashing.length > 0 && clash?.key !== clashKey) {
      setClash({
        key: clashKey,
        message: `This overlaps ${clashing
          .map((c) => `“${c.title}” (${c.start_time.slice(0, 5)}–${c.end_time.slice(0, 5)})`)
          .join(", ")}. Change the time, or save again to keep both.`,
      });
      return;
    }

    const when = {
      ...(repeat === "once"
        ? { date: onceDate, day_of_week: dayOfWeekFor(onceDate) }
        : { day_of_week: dayOfWeek }),
      goal_id: linkedGoal,
      goal_amount: goalAmount,
      is_flexible: flexible,
    };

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
              defaultValue={item?.title ?? preset?.title}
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
                defaultValue={item?.category ?? preset?.category}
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

          {goalOptions.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
              <div className="space-y-1.5">
                <Label>Counts toward goal</Label>
                <Select value={goalId} onValueChange={setGoalId}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_GOAL}>No goal</SelectItem>
                    {lifeOptions.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>Life goals</SelectLabel>
                        {lifeOptions.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {moneyOptions.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>Money goals</SelectLabel>
                        {moneyOptions.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
              </div>
              {goalId !== NO_GOAL && (
                <div className="space-y-1.5">
                  <Label htmlFor="goal_amount" className="truncate">
                    Adds ({selectedGoal?.kind === "money" ? DISPLAY_CURRENCY : (selectedGoal?.unit ?? "units")})
                  </Label>
                  <Input
                    id="goal_amount"
                    name="goal_amount"
                    type="number"
                    min="0"
                    step="any"
                    key={goalId}
                    defaultValue={item?.goal_id === goalId ? item.goal_amount : 1}
                  />
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Can it move?</Label>
            <div className="flex gap-1 rounded-full bg-secondary p-1">
              {(
                [
                  [false, "Fixed"],
                  [true, "Flexible"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFlexible(value)}
                  className={cn(
                    "flex-1 rounded-full py-1.5 text-sm font-medium transition-colors",
                    flexible === value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {flexible
                ? "Can be moved when the day gets full or it's missed."
                : "Happens at this time: work, meals, worship, routines."}
            </p>
          </div>

          {clash && (
            <p className="rounded-xl border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
              {clash.message}
            </p>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : clash ? "Save anyway" : isEdit ? "Save changes" : "Add block"}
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
