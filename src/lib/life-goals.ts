// The 2027 life plan: goals grouped into 13 areas of life, each area with a
// priority you can change through the year. Goals are paced against today and
// broken down into quarterly, monthly and weekly targets.
//
// Period targets aren't stored — they're an even split of the target across
// the goal's date range, so editing the target or dates re-plans every period.
// Milestone goals (kind "milestones") are measured by their checklist instead.

import {
  Brain,
  Briefcase,
  Compass,
  Heart,
  HeartPulse,
  House,
  Languages,
  Leaf,
  Mic,
  Music,
  Palette,
  PiggyBank,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  addDays,
  dateKeyOf,
  daysBetween,
  fromDateKey,
  startOfWeek,
  toDateKey,
  type DateKey,
} from "@/lib/dates";
import type { Contribution, Goal, Milestone } from "@/lib/goals-data";

export type LifeArea =
  | "health"
  | "intellect"
  | "social"
  | "communication"
  | "language"
  | "creativity"
  | "music"
  | "career"
  | "finance"
  | "relationships"
  | "experiences"
  | "wellbeing"
  | "lifestyle";

export type AreaPriority = "high" | "medium" | "low" | "paused";

export type LifeAreaInfo = {
  key: LifeArea;
  label: string;
  description: string;
  color: string;
  icon: LucideIcon;
  defaultPriority: AreaPriority;
};

// Order = the plan's own numbering. Defaults follow the stated top three
// (health, intellect, social); everything else is kept up, not pushed.
export const lifeAreas: LifeAreaInfo[] = [
  { key: "health", label: "Health & fitness", description: "Exercise, sleep, nutrition, the outdoors", color: "#e87a30", icon: HeartPulse, defaultPriority: "high" },
  { key: "intellect", label: "Intellect & reading", description: "Books, essays, ideas, writing up what you learn", color: "#7c6fd4", icon: Brain, defaultPriority: "high" },
  { key: "social", label: "Social & network", description: "Friendships, events, communities, new connections", color: "#d45a8a", icon: Users, defaultPriority: "high" },
  { key: "communication", label: "Communication", description: "Public speaking, presenting, storytelling", color: "#c2417a", icon: Mic, defaultPriority: "medium" },
  { key: "language", label: "French", description: "Vocabulary, grammar, listening, speaking", color: "#2f6fd0", icon: Languages, defaultPriority: "medium" },
  { key: "creativity", label: "Creativity & culture", description: "Photography, design, art, Ghanaian & African culture", color: "#d99a1e", icon: Palette, defaultPriority: "low" },
  { key: "music", label: "Music", description: "An instrument, theory, discovering music", color: "#9b59b6", icon: Music, defaultPriority: "low" },
  { key: "career", label: "Career & business", description: "AI, architecture, leadership, sales, strategy", color: "#4a8fd4", icon: Briefcase, defaultPriority: "medium" },
  { key: "finance", label: "Finance", description: "Budget, investing, emergency reserve, literacy", color: "#16a34a", icon: PiggyBank, defaultPriority: "medium" },
  { key: "relationships", label: "Relationships & family", description: "Family time, friends, listening", color: "#e0575b", icon: Heart, defaultPriority: "medium" },
  { key: "experiences", label: "Experiences & travel", description: "New places in Ghana, festivals, new things", color: "#0e9384", icon: Compass, defaultPriority: "low" },
  { key: "wellbeing", label: "Wellbeing", description: "Journaling, reflection, rest, stress", color: "#3aaa6a", icon: Leaf, defaultPriority: "medium" },
  { key: "lifestyle", label: "Lifestyle & organisation", description: "Space, files, routines, fewer distractions", color: "#8a8778", icon: House, defaultPriority: "low" },
];

export const lifeAreaByKey = Object.fromEntries(lifeAreas.map((a) => [a.key, a])) as Record<
  LifeArea,
  LifeAreaInfo
>;

export function isLifeArea(value: string | null): value is LifeArea {
  return value !== null && value in lifeAreaByKey;
}

export const areaPriorityLabels: Record<AreaPriority, string> = {
  high: "High priority",
  medium: "Medium",
  low: "Low",
  paused: "Paused",
};

const priorityRank: Record<AreaPriority, number> = { high: 0, medium: 1, low: 2, paused: 3 };

/** Areas ordered by their current priority (ties keep the plan's order). */
export function sortAreas(priorities: Partial<Record<LifeArea, AreaPriority>>) {
  return [...lifeAreas]
    .map((area) => ({ area, priority: priorities[area.key] ?? area.defaultPriority }))
    .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
}

export const goalPriorityRank: Record<Goal["priority"], number> = { high: 0, medium: 1, low: 2 };

/** A goal with its area and start date resolved (older money goals had neither). */
export type LifeGoal = Goal & { area: LifeArea; start_date: DateKey };

export function asLifeGoal(goal: Goal): LifeGoal {
  return {
    ...goal,
    area: isLifeArea(goal.area) ? goal.area : "finance",
    start_date: goal.start_date ?? `${goal.target_date.slice(0, 4)}-01-01`,
  };
}

/**
 * For milestone goals, progress is the checklist: target = milestones,
 * current = done. Other goals are returned unchanged.
 */
export function withMilestoneProgress(goal: LifeGoal, milestones: Milestone[]): LifeGoal {
  if (goal.kind !== "milestones") return goal;
  const own = milestones.filter((m) => m.goal_id === goal.id);
  return { ...goal, target: own.length, current: own.filter((m) => m.done_at).length };
}

/** Quick-start ideas per area, drawn from the 2027 plan. They only prefill the form. */
export const lifeGoalTemplates: {
  area: LifeArea;
  name: string;
  kind: "count" | "milestones" | "money";
  unit?: string;
  target?: number;
}[] = [
  { area: "health", name: "Exercise 150 sessions", kind: "count", unit: "sessions", target: 150 },
  { area: "health", name: "Learn 12 new recipes", kind: "count", unit: "recipes", target: 12 },
  { area: "intellect", name: "Read 12 books", kind: "count", unit: "books", target: 12 },
  { area: "intellect", name: "Reading sessions (20–30 min)", kind: "count", unit: "sessions", target: 250 },
  { area: "social", name: "Attend 12 social events", kind: "count", unit: "events", target: 12 },
  { area: "communication", name: "Give 4 structured presentations", kind: "count", unit: "presentations", target: 4 },
  { area: "language", name: "French practice (15–20 min)", kind: "count", unit: "sessions", target: 250 },
  { area: "creativity", name: "Complete 4 creative projects", kind: "count", unit: "projects", target: 4 },
  { area: "music", name: "Learn the basics of an instrument", kind: "milestones" },
  { area: "career", name: "Complete 4 professional courses", kind: "count", unit: "courses", target: 4 },
  { area: "finance", name: "Invest GHS 72,000", kind: "money", target: 72000 },
  { area: "relationships", name: "Quality family time", kind: "count", unit: "times", target: 40 },
  { area: "experiences", name: "Visit 4 new places in Ghana", kind: "milestones" },
  { area: "wellbeing", name: "Journal entries", kind: "count", unit: "entries", target: 250 },
  { area: "lifestyle", name: "Monthly digital clean-up", kind: "count", unit: "clean-ups", target: 12 },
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
  | { kind: "paused" }
  | { kind: "dropped" }
  | { kind: "done" }
  | { kind: "not-started"; startsOn: DateKey }
  | { kind: "on-track"; ahead: number }
  | { kind: "behind"; by: number }
  | { kind: "ended"; short: number };

/**
 * Where a goal stands today. Pass milestone goals through
 * `withMilestoneProgress` first; for them, "behind" counts overdue milestones.
 */
export function paceStatus(goal: LifeGoal, today: DateKey, milestones: Milestone[] = []): PaceStatus {
  if (goal.status === "paused") return { kind: "paused" };
  if (goal.status === "dropped") return { kind: "dropped" };
  if (goal.status === "completed") return { kind: "done" };
  if (goal.target > 0 && goal.current >= goal.target) return { kind: "done" };
  if (goal.kind === "milestones") {
    const overdue = milestones.filter(
      (m) => m.goal_id === goal.id && !m.done_at && m.due_date && m.due_date < today
    ).length;
    if (today < goal.start_date) return { kind: "not-started", startsOn: goal.start_date };
    return overdue > 0 ? { kind: "behind", by: overdue } : { kind: "on-track", ahead: 0 };
  }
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

/**
 * What counts toward a period's target: contributions minus withdrawals.
 * Investment returns grow the balance but aren't effort, so they're left
 * out here (they're shown separately).
 */
export function sumLogged(contributions: Contribution[], goalId: string, start: DateKey, end: DateKey) {
  let total = 0;
  for (const c of contributions) {
    if (c.goal_id !== goalId || c.type === "return") continue;
    const day = dateKeyOf(c.occurred_at);
    if (day >= start && day <= end) total += c.type === "withdrawal" ? -c.amount : c.amount;
  }
  return total;
}

/** Totals of each entry type for a goal in a date range (for money goals). */
export function sumByType(contributions: Contribution[], goalId: string, start: DateKey, end: DateKey) {
  const totals = { contribution: 0, return: 0, withdrawal: 0 };
  for (const c of contributions) {
    if (c.goal_id !== goalId) continue;
    const day = dateKeyOf(c.occurred_at);
    if (day >= start && day <= end) totals[c.type] += c.amount;
  }
  return totals;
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

export type AreaPriorities = Partial<Record<LifeArea, AreaPriority>>;

/** Rows from `life_area_settings` → { area: priority }. Unknown areas are ignored. */
export function toAreaPriorities(rows: { area: string; priority: string }[]): AreaPriorities {
  const out: AreaPriorities = {};
  for (const row of rows) {
    if (isLifeArea(row.area) && row.priority in priorityRank) out[row.area] = row.priority as AreaPriority;
  }
  return out;
}
