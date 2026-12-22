// How the schedule lines up with goals for the week being viewed:
// what each goal needs this period, what's been logged, and how much the
// schedule actually plans for it (linked blocks that week).

import { fromDateKey, toDateKey, type DateKey } from "@/lib/dates";
import type { Contribution, Goal, Milestone } from "@/lib/goals-data";
import {
  asLifeGoal,
  currentWeekTarget,
  goalPriorityRank,
  lifeAreaByKey,
  sortAreas,
  sumLogged,
  withMilestoneProgress,
  type AreaPriority,
  type LifeArea,
} from "@/lib/life-goals";
import { itemsOn, logKey, type ScheduleItem, type ScheduleLog } from "@/lib/schedule-data";

export type GoalWeekSummary = {
  goal: Goal;
  area: LifeArea;
  /** Count goals are tracked per week, money goals per month, milestone goals by what's due this month. */
  period: "week" | "month" | "milestones";
  /** Milestone goals: unfinished milestones due by the end of the viewed month. */
  dueMilestones: Milestone[];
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

function monthsInclusive(from: DateKey, to: DateKey) {
  const a = fromDateKey(from);
  const b = fromDateKey(to);
  return Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1);
}

export function summarizeGoalsForWeek({
  goals,
  contributions,
  milestones,
  areaPriorities,
  items,
  logs,
  weekDates,
  selected,
}: {
  goals: Goal[];
  contributions: Contribution[];
  milestones: Milestone[];
  areaPriorities: Partial<Record<LifeArea, AreaPriority>>;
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

  const areaOrder = new Map(sortAreas(areaPriorities).map(({ area, priority }, i) => [area.key, { i, priority }]));
  const month = monthBounds(selected);
  const summaries: GoalWeekSummary[] = [];

  for (const raw of goals) {
    const goal = withMilestoneProgress(asLifeGoal(raw), milestones);
    if (goal.status !== "active") continue;
    if (areaOrder.get(goal.area)?.priority === "paused") continue;
    if (goal.kind !== "milestones" && goal.current >= goal.target) continue;
    if (goal.start_date > sunday || goal.target_date < monday) continue;
    const plan = planned.get(goal.id) ?? { amount: 0, blocks: 0 };
    const base = { goal, area: goal.area, planned: plan.amount, plannedBlocks: plan.blocks, dueMilestones: [] };

    if (goal.kind === "milestones") {
      const due = milestones
        .filter((m) => m.goal_id === goal.id && !m.done_at && m.due_date && m.due_date <= month.end)
        .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
      if (due.length === 0) continue;
      summaries.push({ ...base, period: "milestones", dueMilestones: due, logged: 0, target: due.length });
    } else if (goal.kind === "money") {
      const loggedThisMonth = sumLogged(contributions, goal.id, month.start, month.end);
      // What was left at the start of this month, spread over the months remaining.
      const remainingAtMonthStart = Math.max(0, goal.target - goal.current + loggedThisMonth);
      const months = monthsInclusive(month.start, goal.target_date < month.start ? month.start : goal.target_date);
      summaries.push({
        ...base,
        period: "month",
        logged: loggedThisMonth,
        target: Math.ceil(remainingAtMonthStart / months),
      });
    } else {
      const ref = monday < goal.start_date ? goal.start_date : monday;
      const week = currentWeekTarget(goal, contributions, ref);
      if (!week) continue;
      summaries.push({ ...base, period: "week", logged: week.logged, target: week.target });
    }
  }

  // Highest-priority areas first, then the goal's own priority.
  return summaries.sort(
    (a, b) =>
      (areaOrder.get(a.area)?.i ?? 99) - (areaOrder.get(b.area)?.i ?? 99) ||
      goalPriorityRank[a.goal.priority] - goalPriorityRank[b.goal.priority]
  );
}

/** Which schedule category a new block for this goal should default to. */
export function scheduleCategoryForGoal(goal: Goal) {
  const byArea: Partial<Record<LifeArea, string>> = {
    health: "Fitness",
    intellect: "Study",
    language: "Study",
    career: "Work",
    creativity: "Project",
    music: "Game",
  };
  return byArea[asLifeGoal(goal).area] ?? "Life";
}

export function colorForGoal(goal: Goal) {
  return lifeAreaByKey[asLifeGoal(goal).area].color;
}
