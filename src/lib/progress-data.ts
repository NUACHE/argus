// Numbers for the Progress page: consistency over time, habit completion,
// and what's coming up. Pure functions over schedule items + logs.

import { addDays, startOfWeek, type DateKey } from "@/lib/dates";
import type { Milestone } from "@/lib/goals-data";
import { itemsOn, logKey, type ScheduleItem, type ScheduleLog } from "@/lib/schedule-data";

type Tally = { done: number; missed: number; open: number };

function tallyDay(items: ScheduleItem[], logs: Map<string, ScheduleLog>, date: DateKey, into: Tally, filter?: (i: ScheduleItem) => boolean) {
  for (const item of itemsOn(items, date)) {
    if (filter && !filter(item)) continue;
    const status = logs.get(logKey(item.id, date))?.status;
    if (status === "done") into.done += 1;
    else if (status === "missed") into.missed += 1;
    else if (!status) into.open += 1;
  }
}

/** Completion rate per week (Mon–Sun) for the last `weeks` weeks, oldest first. */
export function weeklyCompletion(
  items: ScheduleItem[],
  logs: Map<string, ScheduleLog>,
  today: DateKey,
  weeks = 12
) {
  const thisMonday = startOfWeek(today);
  return Array.from({ length: weeks }, (_, i) => {
    const monday = addDays(thisMonday, -7 * (weeks - 1 - i));
    const t: Tally = { done: 0, missed: 0, open: 0 };
    for (let d = 0; d < 7; d++) {
      const date = addDays(monday, d);
      if (date > today) break;
      tallyDay(items, logs, date, t);
    }
    const counted = t.done + t.missed + t.open;
    return { weekStart: monday, done: t.done, counted, rate: counted ? t.done / counted : null };
  });
}

export type HabitStat = { title: string; goalId: string | null; category: string; done: number; scheduled: number };

/**
 * Completion of recurring habits (blocks that count toward a goal, plus
 * training), grouped by title, over a range up to today.
 */
export function habitStats(
  items: ScheduleItem[],
  logs: Map<string, ScheduleLog>,
  from: DateKey,
  to: DateKey,
  today: DateKey
): HabitStat[] {
  const isHabit = (i: ScheduleItem) => i.date === null && (i.goal_id !== null || i.category === "Fitness");
  const byTitle = new Map<string, HabitStat>();
  for (let date = from; date <= to && date <= today; date = addDays(date, 1)) {
    for (const item of itemsOn(items, date)) {
      if (!isHabit(item)) continue;
      const status = logs.get(logKey(item.id, date))?.status;
      if (status === "skipped" || status === "rescheduled") continue;
      const stat = byTitle.get(item.title) ?? {
        title: item.title,
        goalId: item.goal_id,
        category: item.category,
        done: 0,
        scheduled: 0,
      };
      stat.scheduled += 1;
      if (status === "done") stat.done += 1;
      byTitle.set(item.title, stat);
    }
  }
  return [...byTitle.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export type Upcoming =
  | { kind: "block"; date: DateKey; title: string; time: string }
  | { kind: "milestone"; date: DateKey; title: string; goalId: string };

/** One-off blocks in the next 7 days and milestones due in the next 30. */
export function upcoming(items: ScheduleItem[], milestones: Milestone[], today: DateKey): Upcoming[] {
  const weekEnd = addDays(today, 7);
  const monthEnd = addDays(today, 30);
  const blocks: Upcoming[] = items
    .filter((i) => i.date && i.date >= today && i.date <= weekEnd)
    .map((i) => ({ kind: "block", date: i.date!, title: i.title, time: i.start_time.slice(0, 5) }));
  const due: Upcoming[] = milestones
    .filter((m) => !m.done_at && m.due_date && m.due_date >= today && m.due_date <= monthEnd)
    .map((m) => ({ kind: "milestone", date: m.due_date!, title: m.title, goalId: m.goal_id }));
  return [...blocks, ...due].sort((a, b) => a.date.localeCompare(b.date));
}
