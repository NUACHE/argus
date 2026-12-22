// Life goals: measurable yearly targets grouped by area of life, broken down
// into quarterly, monthly and weekly targets, and paced against today.
//
// A life goal is a row in `goals` with an `area` (money goals have none). Its
// period targets aren't stored — they're an even split of the target across
// the goal's date range, so editing the target or dates re-plans every period.

import { Brain, Briefcase, HeartPulse, Users, type LucideIcon } from "lucide-react";
import {
  addDays,
  dateKeyOf,
  daysBetween,
  fromDateKey,
  startOfWeek,
  toDateKey,
  type DateKey,
} from "@/lib/dates";
import type { Contribution, Goal } from "@/lib/goals-data";

export type LifeArea = "health" | "mind" | "social" | "work";

export type LifeAreaInfo = {
  key: LifeArea;
  label: string;
  description: string;
  color: string;
  icon: LucideIcon;
};

export const lifeAreas: LifeAreaInfo[] = [
  {
    key: "health",
    label: "Health",
    description: "Fitness, sleep, nutrition, wellbeing",
    color: "#e87a30",
    icon: HeartPulse,
  },
  {
    key: "mind",
    label: "Mind",
    description: "Reading, learning, French, chess",
    color: "#7c6fd4",
    icon: Brain,
  },
  {
    key: "social",
    label: "Social",
    description: "Friendships, communication, public speaking",
    color: "#d45a8a",
    icon: Users,
  },
  {
    key: "work",
    label: "Work & career",
    description: "Skills, projects, career moves",
    color: "#4a8fd4",
    icon: Briefcase,
  },
];

export const lifeAreaByKey = Object.fromEntries(lifeAreas.map((a) => [a.key, a])) as Record<
  LifeArea,
  LifeAreaInfo
>;

export type LifeGoal = Goal & { area: LifeArea; start_date: DateKey };

export function isLifeGoal(goal: Goal): goal is LifeGoal {
  return Boolean(goal.area);
}

/** Quick-start suggestions shaped around the stated 2027 priorities. Only prefill the form. */
export const lifeGoalTemplates: { area: LifeArea; name: string; unit: string; target: number }[] = [
  { area: "health", name: "Work out 150 times", unit: "workouts", target: 150 },
  { area: "health", name: "Run 500 km", unit: "km", target: 500 },
  { area: "mind", name: "Read 24 books", unit: "books", target: 24 },
  { area: "mind", name: "French practice", unit: "sessions", target: 150 },
  { area: "mind", name: "Play 150 chess games", unit: "games", target: 150 },
  { area: "social", name: "Give 6 talks or presentations", unit: "talks", target: 6 },
  { area: "social", name: "Meet 24 new people", unit: "people", target: 24 },
  { area: "social", name: "Organise 12 meet-ups with friends", unit: "meet-ups", target: 12 },
];

export const PLAN_YEAR = 2027;

export function defaultGoalRange(today: DateKey) {
  // Before 2027 starts, plan for 2027; once in it (or later), plan for the current year.
  const year = Math.max(PLAN_YEAR, fromDateKey(today).getFullYear());
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

// ---------------------------------------------------------------------------
// Pacing
// ---------------------------------------------------------------------------

function roundForGoal(goal: Pick<Goal, "target">, value: number) {
  // Whole-number goals (books, talks) get whole-number milestones; fractional
  // ones (km, hours) keep a decimal.
  return Number.isInteger(goal.target) ? Math.round(value) : Math.round(value * 10) / 10;
}

/** How much of the target should be done by the end of `date`, on an even pace. */
export function expectedBy(goal: LifeGoal, date: DateKey) {
  if (date < goal.start_date) return 0;
  if (date >= goal.target_date) return goal.target;
  const fraction = daysBetween(goal.start_date, date) / daysBetween(goal.start_date, goal.target_date);
  return roundForGoal(goal, goal.target * fraction);
}

export type PaceStatus =
  | { kind: "done" }
  | { kind: "not-started"; startsOn: DateKey }
  | { kind: "on-track"; ahead: number }
  | { kind: "behind"; by: number }
  | { kind: "ended"; short: number };

export function paceStatus(goal: LifeGoal, today: DateKey): PaceStatus {
  if (goal.current >= goal.target) return { kind: "done" };
  if (today < goal.start_date) return { kind: "not-started", startsOn: goal.start_date };
  if (today > goal.target_date) return { kind: "ended", short: roundForGoal(goal, goal.target - goal.current) };
  const diff = roundForGoal(goal, goal.current - expectedBy(goal, today));
  return diff >= 0 ? { kind: "on-track", ahead: diff } : { kind: "behind", by: -diff };
}

// ---------------------------------------------------------------------------
// Period breakdown
// ---------------------------------------------------------------------------

export type PeriodTarget = {
  key: string;
  label: string;
  start: DateKey;
  end: DateKey;
  target: number;
  logged: number;
  state: "past" | "current" | "future";
};

function sumLogged(contributions: Contribution[], goalId: string, start: DateKey, end: DateKey) {
  let total = 0;
  for (const c of contributions) {
    if (c.goal_id !== goalId) continue;
    const day = dateKeyOf(c.occurred_at);
    if (day >= start && day <= end) total += c.amount;
  }
  return total;
}

function periodFor(
  goal: LifeGoal,
  contributions: Contribution[],
  today: DateKey,
  key: string,
  label: string,
  rawStart: DateKey,
  rawEnd: DateKey
): PeriodTarget {
  // Clip to the goal's own range, so a goal starting mid-quarter only gets
  // the share of target its days in that quarter deserve.
  const start = rawStart < goal.start_date ? goal.start_date : rawStart;
  const end = rawEnd > goal.target_date ? goal.target_date : rawEnd;
  return {
    key,
    label,
    start,
    end,
    target: roundForGoal(goal, expectedBy(goal, end) - expectedBy(goal, addDays(start, -1))),
    logged: roundForGoal(goal, sumLogged(contributions, goal.id, start, end)),
    state: today > end ? "past" : today < start ? "future" : "current",
  };
}

function monthEnd(year: number, monthIndex: number) {
  return toDateKey(new Date(year, monthIndex + 1, 0));
}

export function quarterTargets(goal: LifeGoal, contributions: Contribution[], today: DateKey) {
  const periods: PeriodTarget[] = [];
  const first = fromDateKey(goal.start_date);
  const last = fromDateKey(goal.target_date);
  let year = first.getFullYear();
  let q = Math.floor(first.getMonth() / 3);
  while (year < last.getFullYear() || (year === last.getFullYear() && q <= Math.floor(last.getMonth() / 3))) {
    const start = toDateKey(new Date(year, q * 3, 1));
    const end = monthEnd(year, q * 3 + 2);
    const multiYear = first.getFullYear() !== last.getFullYear();
    periods.push(
      periodFor(goal, contributions, today, `${year}-Q${q + 1}`, `Q${q + 1}${multiYear ? ` ${year}` : ""}`, start, end)
    );
    q += 1;
    if (q === 4) {
      q = 0;
      year += 1;
    }
  }
  return periods;
}

export function monthTargets(goal: LifeGoal, contributions: Contribution[], today: DateKey) {
  const periods: PeriodTarget[] = [];
  const first = fromDateKey(goal.start_date);
  const last = fromDateKey(goal.target_date);
  const cursor = new Date(first.getFullYear(), first.getMonth(), 1);
  while (cursor <= last) {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    periods.push(
      periodFor(
        goal,
        contributions,
        today,
        `${y}-${m + 1}`,
        cursor.toLocaleDateString("en-GB", { month: "short" }),
        toDateKey(cursor),
        monthEnd(y, m)
      )
    );
    cursor.setMonth(m + 1);
  }
  return periods;
}

/** The week containing `today` (Mon–Sun), clipped to the goal's range. Null outside the range. */
export function currentWeekTarget(goal: LifeGoal, contributions: Contribution[], today: DateKey) {
  if (today < goal.start_date || today > goal.target_date) return null;
  const monday = startOfWeek(today);
  const week = periodFor(goal, contributions, today, monday, "This week", monday, addDays(monday, 6));
  // Weekly shares are often fractional (24 books a year ≈ 0.5 a week), so
  // keep one decimal here rather than rounding to 0 or 1.
  const share = daysBetween(week.start, week.end) / daysBetween(goal.start_date, goal.target_date);
  return { ...week, target: Math.round(goal.target * share * 10) / 10 };
}

/** Formats a period amount: whole numbers plain, fractions to one decimal. */
export function formatAmount(value: number) {
  return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(1);
}
