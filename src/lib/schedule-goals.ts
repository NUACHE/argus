// How the schedule lines up with goals for the week being viewed:
// what each goal needs this period, what's been logged, and how much the
// schedule actually plans for it (linked blocks that week).

import { dateKeyOf, fromDateKey, toDateKey, type DateKey } from "@/lib/dates";
import type { Contribution, Goal } from "@/lib/goals-data";
import { currentWeekTarget, isLifeGoal, type LifeArea } from "@/lib/life-goals";
import { itemsOn, logKey, type ScheduleItem, type ScheduleLog } from "@/lib/schedule-data";

export type GoalWeekSummary = {
  goal: Goal;
  /** Life goals are tracked per week, money goals per month. */
  period: "week" | "month";
  logged: number;
  /** What this period needs to stay on an even pace. */
  target: number;
  /** Total `goal_amount` of linked blocks in the viewed week (skipped/moved ones excluded). */
  planned: number;
  plannedBlocks: number;
};

export function monthBounds(date: DateKey) {
  const d = fromDateKey(date);
  return {
    start: toDateKey(new Date(d.getFullYear(), d.getMonth(), 1)),
    end: toDateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
  };
}

/** The date range of contributions the goals panel needs for a given week. */
export function goalDataRange(weekDates: DateKey[], selected: DateKey) {
  const month = monthBounds(selected);
  const from = weekDates[0] < month.start ? weekDates[0] : month.start;
  const to = weekDates[6] > month.end ? weekDates[6] : month.end;
  return { from, to };
}

function sumBetween(contributions: Contribution[], goalId: string, from: DateKey, to: DateKey) {
  let total = 0;
  for (const c of contributions) {
    if (c.goal_id !== goalId) continue;
    const day = dateKeyOf(c.occurred_at);
    if (day >= from && day <= to) total += c.amount;
  }
  return total;
}

function monthsInclusive(from: DateKey, to: DateKey) {
  const a = fromDateKey(from);
  const b = fromDateKey(to);
  return Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1);
}

export function summarizeGoalsForWeek({
  goals,
  contributions,
  items,
  logs,
  weekDates,
  selected,
}: {
  goals: Goal[];
  contributions: Contribution[];
  items: ScheduleItem[];
  logs: Map<string, ScheduleLog>;
  weekDates: DateKey[];
  selected: DateKey;
}): GoalWeekSummary[] {
  const monday = weekDates[0];
  const sunday = weekDates[6];

  // What the schedule plans for each goal this week.
  const planned = new Map<string, { amount: number; blocks: number }>();
  for (const date of weekDates) {
    for (const item of itemsOn(items, date)) {
      if (!item.goal_id) continue;
      const status = logs.get(logKey(item.id, date))?.status;
      if (status === "skipped" || status === "rescheduled") continue;
      const entry = planned.get(item.goal_id) ?? { amount: 0, blocks: 0 };
      entry.amount += item.goal_amount;
      entry.blocks += 1;
      planned.set(item.goal_id, entry);
    }
  }

  const summaries: GoalWeekSummary[] = [];
  for (const goal of goals) {
    if (goal.current >= goal.target) continue;
    const plan = planned.get(goal.id) ?? { amount: 0, blocks: 0 };

    if (isLifeGoal(goal)) {
      if (goal.start_date > sunday || goal.target_date < monday) continue;
      const ref = monday < goal.start_date ? goal.start_date : monday;
      const week = currentWeekTarget(goal, contributions, ref);
      if (!week) continue;
      summaries.push({
        goal,
        period: "week",
        logged: week.logged,
        target: week.target,
        planned: plan.amount,
        plannedBlocks: plan.blocks,
      });
    } else {
      if (goal.target_date < monday) continue;
      const month = monthBounds(selected);
      const loggedThisMonth = sumBetween(contributions, goal.id, month.start, month.end);
      // What was left at the start of this month, spread over the months remaining.
      const remainingAtMonthStart = Math.max(0, goal.target - goal.current + loggedThisMonth);
      const months = monthsInclusive(month.start, goal.target_date < month.start ? month.start : goal.target_date);
      summaries.push({
        goal,
        period: "month",
        logged: loggedThisMonth,
        target: Math.ceil(remainingAtMonthStart / months),
        planned: plan.amount,
        plannedBlocks: plan.blocks,
      });
    }
  }
  return summaries;
}

/** Which schedule category a new block for this goal should default to. */
export function scheduleCategoryForGoal(goal: Goal) {
  const byArea: Record<LifeArea, string> = {
    health: "Fitness",
    mind: "Study",
    social: "Life",
    work: "Work",
  };
  return goal.area ? (byArea[goal.area as LifeArea] ?? "Life") : "Life";
}
