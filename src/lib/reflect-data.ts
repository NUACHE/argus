// Daily check-ins and reviews: types, periods, and the numbers a review is
// built on. Everything here is pure (no I/O) so it can be tested directly.

import { addDays, fromDateKey, startOfWeek, toDateKey, type DateKey } from "@/lib/dates";
import type { Contribution, Goal, Milestone } from "@/lib/goals-data";
import {
  asLifeGoal,
  lifeAreaByKey,
  sortAreas,
  sumLogged,
  type AreaPriorities,
  type LifeArea,
} from "@/lib/life-goals";
import { itemsOn, logKey, type ScheduleItem, type ScheduleLog } from "@/lib/schedule-data";

// ---------------------------------------------------------------------------
// Check-ins
// ---------------------------------------------------------------------------

export type Checkin = {
  date: DateKey;
  mood: number | null;
  energy: number | null;
  stress: number | null;
  /** About the night before. */
  slept_by_11: boolean | null;
  habits: Record<string, boolean>;
  went_well: string | null;
  on_mind: string | null;
};

export const checkinColumns = "date, mood, energy, stress, slept_by_11, habits, went_well, on_mind";

/** The daily foundations from the plan that aren't already schedule blocks. */
export const dailyHabits: { key: string; label: string; weekdaysOnly?: boolean }[] = [
  { key: "water", label: "2 litres of water" },
  { key: "protein", label: "Protein at every meal" },
  { key: "phone_limit", label: "Social media within 45 min" },
  { key: "work_cutoff", label: "No work after 21:30" },
  { key: "spoke_up", label: "Spoke up in a meeting", weekdaysOnly: true },
];

export const scoreLabels = {
  mood: ["Low", "Meh", "Okay", "Good", "Great"],
  energy: ["Drained", "Low", "Okay", "Good", "Full"],
  stress: ["Calm", "Light", "Some", "High", "Very high"],
} as const;

function average(values: number[]) {
  return values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
}

export function checkinStats(checkins: Checkin[], from: DateKey, to: DateKey) {
  const inRange = checkins.filter((c) => c.date >= from && c.date <= to);
  const nums = (key: "mood" | "energy" | "stress") =>
    inRange.map((c) => c[key]).filter((v): v is number => typeof v === "number");
  const habitRates = Object.fromEntries(
    dailyHabits.map((h) => {
      const relevant = inRange.filter((c) => !h.weekdaysOnly || isWeekday(c.date));
      return [h.key, { done: relevant.filter((c) => c.habits?.[h.key]).length, of: relevant.length }];
    })
  ) as Record<string, { done: number; of: number }>;
  return {
    days: inRange.length,
    mood: average(nums("mood")),
    energy: average(nums("energy")),
    stress: average(nums("stress")),
    sleptBy11: inRange.filter((c) => c.slept_by_11).length,
    sleepAnswered: inRange.filter((c) => c.slept_by_11 !== null).length,
    habitRates,
  };
}

function isWeekday(date: DateKey) {
  const d = fromDateKey(date).getDay();
  return d >= 1 && d <= 5;
}

/** Consecutive days checked in, ending today (or yesterday, if today isn't done yet). */
export function checkinStreak(checkins: Checkin[], today: DateKey) {
  const days = new Set(checkins.map((c) => c.date));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * The plan's warning: stress at 4+ for about two weeks means lighten the week.
 * Needs at least 7 check-ins in the last 14 days so one bad day can't trigger it.
 */
export function stressWarning(checkins: Checkin[], today: DateKey) {
  const recent = checkins
    .filter((c) => c.date > addDays(today, -14) && c.date <= today)
    .map((c) => c.stress)
    .filter((v): v is number => typeof v === "number");
  if (recent.length < 7) return null;
  const avg = average(recent)!;
  return avg >= 4 ? avg : null;
}

// ---------------------------------------------------------------------------
// Review periods
// ---------------------------------------------------------------------------

export type ReviewPeriod = "week" | "month" | "quarter" | "year";

export type Review = {
  id: string;
  period: ReviewPeriod;
  period_start: DateKey;
  rating: number | null;
  accomplished: string | null;
  missed: string | null;
  learned: string | null;
  neglected: string | null;
  change_next: string | null;
  worries: string | null;
};

export const reviewColumns =
  "id, period, period_start, rating, accomplished, missed, learned, neglected, change_next, worries";

export const periodNames: Record<ReviewPeriod, string> = {
  week: "Weekly",
  month: "Monthly",
  quarter: "Quarterly",
  year: "Annual",
};

/** The period of the given kind that contains `date`. */
export function periodRange(period: ReviewPeriod, date: DateKey): { start: DateKey; end: DateKey } {
  const d = fromDateKey(date);
  const y = d.getFullYear();
  const m = d.getMonth();
  switch (period) {
    case "week": {
      const start = startOfWeek(date);
      return { start, end: addDays(start, 6) };
    }
    case "month":
      return { start: toDateKey(new Date(y, m, 1)), end: toDateKey(new Date(y, m + 1, 0)) };
    case "quarter": {
      const q = Math.floor(m / 3) * 3;
      return { start: toDateKey(new Date(y, q, 1)), end: toDateKey(new Date(y, q + 3, 0)) };
    }
    case "year":
      return { start: `${y}-01-01`, end: `${y}-12-31` };
  }
}

/** Start of the period `delta` periods away from the one starting at `start`. */
export function shiftPeriod(period: ReviewPeriod, start: DateKey, delta: number): DateKey {
  if (period === "week") return addDays(start, 7 * delta);
  const d = fromDateKey(start);
  const months = period === "month" ? 1 : period === "quarter" ? 3 : 12;
  return toDateKey(new Date(d.getFullYear(), d.getMonth() + months * delta, 1));
}

export function periodLabel(period: ReviewPeriod, start: DateKey) {
  const d = fromDateKey(start);
  switch (period) {
    case "week": {
      const end = fromDateKey(addDays(start, 6));
      const from = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      const to = end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      return `Week of ${from} – ${to}`;
    }
    case "month":
      return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    case "quarter":
      return `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`;
    case "year":
      return String(d.getFullYear());
  }
}

// ---------------------------------------------------------------------------
// Numbers for a review
// ---------------------------------------------------------------------------

function hoursOf(item: Pick<ScheduleItem, "start_time" | "end_time">) {
  const [sh, sm] = item.start_time.split(":").map(Number);
  const [eh, em] = item.end_time.split(":").map(Number);
  return (eh * 60 + em - (sh * 60 + sm)) / 60;
}

/** Schedule completion over a range (only days up to today count). */
export function scheduleStats(
  items: ScheduleItem[],
  logs: Map<string, ScheduleLog>,
  from: DateKey,
  to: DateKey,
  today: DateKey
) {
  let done = 0;
  let missed = 0;
  let open = 0;
  const hoursByCategory = new Map<string, number>();
  for (let date = from; date <= to && date <= today; date = addDays(date, 1)) {
    for (const item of itemsOn(items, date)) {
      const status = logs.get(logKey(item.id, date))?.status;
      if (status === "done") {
        done += 1;
        hoursByCategory.set(item.category, (hoursByCategory.get(item.category) ?? 0) + hoursOf(item));
      } else if (status === "missed") missed += 1;
      else if (!status) open += 1;
    }
  }
  const counted = done + missed + open;
  return {
    done,
    missed,
    open,
    rate: counted ? done / counted : null,
    hoursByCategory: [...hoursByCategory.entries()]
      .map(([category, hours]) => ({ category, hours: Math.round(hours * 10) / 10 }))
      .sort((a, b) => b.hours - a.hours),
  };
}

export type AreaAttention = {
  area: LifeArea;
  label: string;
  /** Goal entries (incl. ticked linked blocks, via the DB trigger) + milestones done in the range. */
  actions: number;
  goals: string[];
};

/**
 * Which areas moved in a period. An area with active goals (and not paused)
 * but no progress at all is what "received too little attention" means.
 */
export function areaAttention({
  goals,
  contributions,
  milestones,
  areaPriorities,
  from,
  to,
}: {
  goals: Goal[];
  contributions: Contribution[];
  milestones: Milestone[];
  areaPriorities: AreaPriorities;
  from: DateKey;
  to: DateKey;
}): AreaAttention[] {
  const active = goals
    .map(asLifeGoal)
    .filter((g) => g.status === "active" && g.start_date <= to && g.target_date >= from);
  const byArea = new Map<LifeArea, AreaAttention>();
  for (const { area, priority } of sortAreas(areaPriorities)) {
    if (priority === "paused") continue;
    const areaGoals = active.filter((g) => g.area === area.key);
    if (areaGoals.length === 0) continue;
    byArea.set(area.key, { area: area.key, label: area.label, actions: 0, goals: [] });
  }

  const goalArea = new Map(active.map((g) => [g.id, g.area]));
  const bump = (goalId: string | null, name?: string) => {
    const area = goalId ? goalArea.get(goalId) : undefined;
    const entry = area ? byArea.get(area) : undefined;
    if (!entry) return;
    entry.actions += 1;
    if (name && !entry.goals.includes(name)) entry.goals.push(name);
  };
  const nameOf = new Map(active.map((g) => [g.id, g.name]));

  for (const g of active) {
    if (sumLogged(contributions, g.id, from, to) > 0) bump(g.id, g.name);
  }
  for (const m of milestones) {
    if (m.done_at) {
      const day = toDateKey(new Date(m.done_at));
      if (day >= from && day <= to) bump(m.goal_id, nameOf.get(m.goal_id));
    }
  }
  return [...byArea.values()];
}

export function neglectedAreas(attention: AreaAttention[]) {
  return attention.filter((a) => a.actions === 0).map((a) => lifeAreaByKey[a.area].label);
}
