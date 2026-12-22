"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, NotebookPen, TriangleAlert, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WeekStrip, type DayProgress } from "@/components/schedule/week-strip";
import { DayNoteBanner } from "@/components/schedule/day-note-banner";
import { ScheduleItemRow } from "@/components/schedule/schedule-item-row";
import { AddScheduleItemDialog } from "@/components/schedule/add-schedule-item-dialog";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { useToday } from "@/lib/use-today";
import { GoalOptionsProvider } from "@/components/schedule/goal-options-context";
import { ScheduleDataProvider } from "@/components/schedule/schedule-context";
import { activeItemsOn, dayLoad, formatHours, loadLabels } from "@/lib/schedule-load";
import { GoalsWeekPanel } from "@/components/schedule/goals-week-panel";
import {
  ScheduleItemFormDialog,
  type SchedulePreset,
} from "@/components/schedule/schedule-item-form-dialog";
import type { Contribution, Goal, Milestone } from "@/lib/goals-data";
import type { AreaPriorities } from "@/lib/life-goals";
import {
  goalDataRange,
  scheduleCategoryForGoal,
  summarizeGoalsForWeek,
} from "@/lib/schedule-goals";
import {
  deleteItem,
  endRecurringFrom,
  fetchGoalProgress,
  fetchLogs,
  setStatus as saveStatus,
  undoReschedule,
} from "@/lib/schedule-actions";
import {
  addDays,
  dayOfWeekFor,
  formatDateLong,
  formatWeekRange,
  indexLogs,
  itemsOn,
  logKey,
  startOfWeek,
  summarizeDay,
  weekDates,
  type DateKey,
  type DayNote,
  type DayOfWeek,
  type ScheduleItem,
  type ScheduleLog,
  type ScheduleStatus,
} from "@/lib/schedule-data";

export function SchedulePageContent({
  initialItems,
  initialNotes,
  initialLogs,
  initialLogRange,
  initialGoals,
  initialContributions,
  milestones,
  areaPriorities,
  checkinDates,
  reviewWeeks,
}: {
  initialItems: ScheduleItem[];
  initialNotes: DayNote[];
  initialLogs: ScheduleLog[];
  /** The date range the server already fetched logs (and goal contributions) for. */
  initialLogRange: { from: DateKey; to: DateKey };
  initialGoals: Goal[];
  initialContributions: Contribution[];
  milestones: Milestone[];
  areaPriorities: AreaPriorities;
  /** Dates with a saved check-in (recent only). */
  checkinDates: string[];
  /** Week starts with a saved weekly review (recent only). */
  reviewWeeks: string[];
}) {
  const today = useToday();
  const [picked, setPicked] = React.useState<DateKey | null>(null);
  const [items, setItems] = React.useState(initialItems);
  const [logs, setLogs] = React.useState(initialLogs);
  const [notes, setNotes] = React.useState(initialNotes);
  const [error, setError] = React.useState<string | null>(null);
  const [goals, setGoals] = React.useState(initialGoals);
  const [contributions, setContributions] = React.useState(initialContributions);
  const [preset, setPreset] = React.useState<SchedulePreset | null>(null);
  const loadedWeeks = React.useRef(new Set<DateKey>());
  // Date range the goal contributions in state cover; grows as you navigate.
  const goalRange = React.useRef(initialLogRange);

  const logIndex = React.useMemo(() => indexLogs(logs), [logs]);

  if (!today) {
    return <Card className="h-96 animate-pulse rounded-3xl border-border/60 shadow-none" />;
  }

  const selected = picked ?? today;
  const dates = weekDates(selected);

  // --- data loading -------------------------------------------------------
  const mergeLogs = (incoming: ScheduleLog[]) =>
    setLogs((prev) => {
      const byKey = indexLogs(prev);
      for (const log of incoming) byKey.set(logKey(log.item_id, log.date), log);
      return [...byKey.values()];
    });

  const ensureWeekLoaded = (date: DateKey) => {
    const monday = startOfWeek(date);
    const sunday = addDays(monday, 6);
    const coveredByServer = monday >= initialLogRange.from && sunday <= initialLogRange.to;
    if (coveredByServer || loadedWeeks.current.has(monday)) return;

    loadedWeeks.current.add(monday);
    fetchLogs(monday, sunday)
      .then(mergeLogs)
      .catch((err) => {
        loadedWeeks.current.delete(monday);
        setError(describeUnexpectedError(err));
      });
  };

  /** Re-reads goals + contributions for the covered range (after ticks, so goal progress stays live). */
  const refreshGoals = () => {
    const { from, to } = goalRange.current;
    fetchGoalProgress(from, to)
      .then(({ goals: fresh, contributions: freshContributions }) => {
        setGoals(fresh);
        setContributions(freshContributions);
      })
      .catch((err) => setError(describeUnexpectedError(err)));
  };

  const ensureGoalDataFor = (date: DateKey) => {
    const needed = goalDataRange(weekDates(date), date);
    const covered = goalRange.current;
    if (needed.from >= covered.from && needed.to <= covered.to) return;
    goalRange.current = {
      from: needed.from < covered.from ? needed.from : covered.from,
      to: needed.to > covered.to ? needed.to : covered.to,
    };
    refreshGoals();
  };

  const goTo = (date: DateKey) => {
    setPicked(date);
    ensureWeekLoaded(date);
    ensureGoalDataFor(date);
  };

  // --- local state helpers ------------------------------------------------
  const putItem = (item: ScheduleItem) =>
    setItems((prev) =>
      prev.some((i) => i.id === item.id) ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item]
    );
  const dropItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setLogs((prev) => prev.filter((l) => l.item_id !== id));
  };
  const putLog = (itemId: string, date: DateKey, log: ScheduleLog | null) =>
    setLogs((prev) => {
      const rest = prev.filter((l) => !(l.item_id === itemId && l.date === date));
      return log ? [...rest, log] : rest;
    });

  const run = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(describeUnexpectedError(err));
    }
  };

  // --- row actions --------------------------------------------------------
  const handleSetStatus = (item: ScheduleItem, status: Exclude<ScheduleStatus, "rescheduled"> | null) => {
    const previous = logIndex.get(logKey(item.id, selected)) ?? null;
    // Optimistic: the tick should feel instant.
    putLog(
      item.id,
      selected,
      status
        ? { id: previous?.id ?? `pending-${item.id}`, item_id: item.id, date: selected, status, moved_item_id: null }
        : null
    );
    const date = selected;
    void run(async () => {
      try {
        putLog(item.id, date, await saveStatus(item, date, status));
        if (item.goal_id) refreshGoals();
      } catch (err) {
        putLog(item.id, date, previous);
        throw err;
      }
    });
  };

  const handleUndoReschedule = (item: ScheduleItem, movedItemId: string | null) =>
    void run(async () => {
      await undoReschedule(item, selected, movedItemId);
      if (movedItemId) dropItem(movedItemId);
      putLog(item.id, selected, null);
      if (item.goal_id) refreshGoals();
    });

  const handleEndFromDate = (item: ScheduleItem) =>
    void run(async () => {
      const updated = await endRecurringFrom(item, selected);
      if (updated) putItem(updated);
      else dropItem(item.id);
    });

  const handleDeleteAll = (item: ScheduleItem) =>
    void run(async () => {
      await deleteItem(item.id);
      dropItem(item.id);
      if (item.goal_id) refreshGoals();
    });

  const saveNote = (day: DayOfWeek, note: DayNote | null) =>
    setNotes((prev) => {
      const rest = prev.filter((n) => n.day_of_week !== day);
      return note ? [...rest, note] : rest;
    });

  // --- derived view -------------------------------------------------------
  const dayItems = itemsOn(items, selected);
  const day = dayOfWeekFor(selected);
  const dayNote = notes.find((n) => n.day_of_week === day)?.note ?? null;
  const summary = summarizeDay(items, logIndex, selected);
  const isFuture = selected > today;
  const load = dayLoad(activeItemsOn(items, logIndex, selected));

  const progress: Record<DateKey, DayProgress> = {};
  let weekDone = 0;
  let weekCounted = 0;
  for (const date of dates) {
    const s = summarizeDay(items, logIndex, date);
    progress[date] = { rate: s.rate, counted: s.counted, load: dayLoad(activeItemsOn(items, logIndex, date)).level };
    if (date <= today) {
      weekDone += s.done;
      weekCounted += s.counted;
    }
  }
  const itemsById = new Map(items.map((i) => [i.id, i]));

  const goalOptions = goals.map(({ id, name, unit, kind, area }) => ({ id, name, unit, kind, area }));
  const goalSummaries = summarizeGoalsForWeek({
    goals,
    contributions,
    milestones,
    areaPriorities,
    items,
    logs: logIndex,
    weekDates: dates,
    selected,
  });

  return (
    <GoalOptionsProvider value={goalOptions}>
      <ScheduleDataProvider value={{ items, logs: logIndex }}>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
          <Card className="rounded-3xl border-border/60 p-4 shadow-none sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous week"
                  onClick={() => goTo(addDays(selected, -7))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border hover:bg-accent"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next week"
                  onClick={() => goTo(addDays(selected, 7))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border hover:bg-accent"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="ml-2">
                  <p className="text-sm font-semibold">{formatWeekRange(selected)}</p>
                  <p className="text-xs text-muted-foreground">
                    {weekCounted > 0
                      ? `${Math.round((weekDone / weekCounted) * 100)}% done so far this week`
                      : startOfWeek(selected) > today
                        ? "Upcoming week"
                        : "Nothing tracked yet this week"}
                  </p>
                </div>
              </div>
              {selected !== today && (
                <Button variant="outline" className="h-9 rounded-full px-4" onClick={() => goTo(today)}>
                  Today
                </Button>
              )}
            </div>

            <WeekStrip dates={dates} selected={selected} today={today} progress={progress} onSelect={goTo} />

            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold">{formatDateLong(selected)}</h2>
                <p className="text-sm text-muted-foreground">
                  {dayItems.length === 0
                    ? "No blocks"
                    : isFuture
                      ? `${dayItems.length} ${dayItems.length === 1 ? "block" : "blocks"} planned`
                      : `${summary.done} of ${summary.counted} done${summary.missed ? ` · ${summary.missed} missed` : ""}`}
                </p>
                {dayItems.length > 0 && (
                  <p
                    className={cn(
                      "mt-0.5 text-xs font-medium",
                      load.level === "overloaded"
                        ? "text-red-600 dark:text-red-400"
                        : load.level === "heavy"
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-muted-foreground"
                    )}
                    title={load.reasons.join(" · ") || undefined}
                  >
                    {loadLabels[load.level]} · {formatHours(load.effortHours)} committed · {formatHours(load.freeHours)} free
                  </p>
                )}
              </div>
              <AddScheduleItemDialog date={selected} onAdded={putItem} />
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                <span className="flex-1">{error}</span>
                <button type="button" aria-label="Dismiss" onClick={() => setError(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {load.level === "overloaded" && selected >= today && (
              <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm">
                <p className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-400">
                  <TriangleAlert className="h-4 w-4" />
                  This day is unrealistic
                </p>
                <ul className="mt-1 list-inside list-disc text-foreground/80">
                  {load.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {load.movable.length > 0 && (
                  <p className="mt-1.5 text-foreground/80">
                    Flexible blocks you could move:{" "}
                    <span className="font-medium">{load.movable.map((i) => i.title).join(", ")}</span>. Use ⋯ →
                    Reschedule → &ldquo;Suggest the next free slot&rdquo;, or skip one.
                  </p>
                )}
              </div>
            )}

            {selected === today && (
              <div className="mt-4 flex flex-wrap gap-2">
                {!checkinDates.includes(today) && (
                  <Link
                    href="/reflect"
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    Daily check-in not done yet
                  </Link>
                )}
                {day === "Sun" && !reviewWeeks.includes(startOfWeek(today)) && (
                  <Link
                    href="/reflect?tab=review"
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    Weekly review
                  </Link>
                )}
              </div>
            )}

            <div className="mt-4">
              <DayNoteBanner day={day} note={dayNote} onSaved={(note) => saveNote(day, note)} />
            </div>

            <div className="mt-4 space-y-2">
              {dayItems.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  Nothing scheduled for this day yet.
                </p>
              ) : (
                dayItems.map((item) => {
                  const log = logIndex.get(logKey(item.id, selected)) ?? null;
                  const movedItem = log?.moved_item_id ? (itemsById.get(log.moved_item_id) ?? null) : null;
                  return (
                    <ScheduleItemRow
                      key={item.id}
                      item={item}
                      date={selected}
                      log={log}
                      movedItem={movedItem}
                      isFuture={isFuture}
                      onSetStatus={(status) => handleSetStatus(item, status)}
                      onRescheduled={({ moved, log: newLog }) => {
                        putItem(moved);
                        putLog(item.id, newLog.date, newLog);
                      }}
                      onUndoReschedule={() => handleUndoReschedule(item, log?.moved_item_id ?? null)}
                      onUpdated={putItem}
                      onEndFromDate={() => handleEndFromDate(item)}
                      onDeleteAll={() => handleDeleteAll(item)}
                    />
                  );
                })
              )}
            </div>
          </Card>

          <GoalsWeekPanel
            summaries={goalSummaries}
            isCurrentWeek={startOfWeek(selected) === startOfWeek(today)}
            onSchedule={(goal) =>
              setPreset({ title: goal.name, category: scheduleCategoryForGoal(goal), goalId: goal.id })
            }
          />
        </div>

        <ScheduleItemFormDialog
          open={preset !== null}
          onOpenChange={(open) => !open && setPreset(null)}
          date={selected}
          preset={preset ?? undefined}
          onSaved={putItem}
        />
      </ScheduleDataProvider>
    </GoalOptionsProvider>
  );
}
