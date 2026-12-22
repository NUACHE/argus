import {
  Car,
  Footprints,
  Gift,
  GraduationCap,
  Home,
  Laptop,
  MoreHorizontal,
  Plane,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { colorForCategory } from "@/lib/categories";
import { formatCurrency, DISPLAY_CURRENCY } from "@/lib/currency";

// Categories are free text — goals aren't matched against anything else the
// way Budget categories are matched against transactions, so there's no
// reason to lock the list down. These are just quick-pick suggestions; any
// other typed category falls back to a hashed color and a generic icon.
export const suggestedGoalCategories = [
  "Tech",
  "Vehicle",
  "Home",
  "Travel",
  "Safety",
  "Celebration",
  "Learning",
  "Health",
  "Investment",
];

const knownGoalCategoryColors: Record<string, string> = {
  Tech: "#4f46c9",
  Vehicle: "#3b82f6",
  Home: "#143a73",
  Travel: "#f7931a",
  Safety: "#12b76a",
  Celebration: "#d6449b",
  Learning: "#0891b2",
  Health: "#e0575b",
  Investment: "#16a34a",
};

const knownGoalCategoryIcons: Record<string, LucideIcon> = {
  Tech: Laptop,
  Vehicle: Car,
  Home: Home,
  Travel: Plane,
  Safety: ShieldCheck,
  Celebration: Gift,
  Learning: GraduationCap,
  Health: Footprints,
  Investment: TrendingUp,
};

export function colorForGoalCategory(category: string) {
  return knownGoalCategoryColors[category] ?? colorForCategory(category);
}

export function iconForGoalCategory(category: string): LucideIcon {
  return knownGoalCategoryIcons[category] ?? MoreHorizontal;
}

export type GoalKind = "money" | "count" | "milestones";
export type GoalPriority = "high" | "medium" | "low";
export type GoalStatus = "active" | "paused" | "completed" | "dropped";
export type ContributionType = "contribution" | "return" | "withdrawal";

export type Goal = {
  id: string;
  name: string;
  category: string;
  kind: GoalKind;
  unit: string | null; // only for kind "count", e.g. "books", "km"
  target: number;
  current: number;
  target_date: string; // ISO date
  /** Life area key (see lib/life-goals). Legacy rows may be null → treated as finance. */
  area: string | null;
  start_date: string | null;
  description: string | null;
  notes: string | null;
  priority: GoalPriority;
  status: GoalStatus;
};

export type Milestone = {
  id: string;
  goal_id: string;
  title: string;
  due_date: string | null;
  done_at: string | null;
  sort_order: number;
};

export const milestoneColumns = "id, goal_id, title, due_date, done_at, sort_order";

export const contributionColumns = "id, goal_id, amount, occurred_at, type";

export const goalColumns =
  "id, name, category, kind, unit, target, current, target_date, area, start_date, description, notes, priority, status";

export type Contribution = {
  id: string;
  goal_id: string;
  amount: number;
  occurred_at: string;
  type: ContributionType;
};

/** How an entry moves the goal: withdrawals subtract, everything else adds. */
export function signedAmount(c: Pick<Contribution, "amount" | "type">) {
  return c.type === "withdrawal" ? -c.amount : c.amount;
}

export function goalPercent(goal: Pick<Goal, "target" | "current">) {
  if (goal.target <= 0) return 0;
  return Math.min(100, Math.round((goal.current / goal.target) * 100));
}

export function formatGoalAmount(goal: Pick<Goal, "kind" | "unit">, value: number) {
  if (goal.kind === "money") return formatCurrency(value, DISPLAY_CURRENCY);
  return `${value.toLocaleString()}${goal.unit ? ` ${goal.unit}` : ""}`;
}

export function formatGoalDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function monthsRemaining(targetDate: string) {
  const msLeft = new Date(targetDate).getTime() - Date.now();
  return Math.max(1, Math.round(msLeft / (1000 * 60 * 60 * 24 * 30)));
}

export function formatCountdown(targetDate: string, percent: number) {
  if (percent >= 100) return "Reached";

  const msLeft = new Date(targetDate).getTime() - Date.now();
  if (msLeft <= 0) return "Overdue";

  const monthsLeft = Math.round(msLeft / (1000 * 60 * 60 * 24 * 30));
  if (monthsLeft < 1) return "Due this month";
  if (monthsLeft === 1) return "1 month left";
  if (monthsLeft < 24) return `${monthsLeft} months left`;
  return `${Math.round(monthsLeft / 12)} years left`;
}

export function suggestedPace(goal: Goal) {
  const months = monthsRemaining(goal.target_date);
  const remaining = Math.max(0, goal.target - goal.current);
  const perMonth = Math.ceil(remaining / months);
  const amount = formatGoalAmount({ kind: goal.kind, unit: goal.unit }, perMonth);

  return goal.kind === "money"
    ? `Save ${amount} a month to reach it by ${formatGoalDate(goal.target_date)}.`
    : `Log ${amount} a month to reach it by ${formatGoalDate(goal.target_date)}.`;
}

export function formatRelativeDate(iso: string) {
  const days = Math.round((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatContributionAmount(
  goal: Pick<Goal, "kind" | "unit">,
  amount: number,
  type: ContributionType = "contribution"
) {
  return `${type === "withdrawal" ? "−" : "+"}${formatGoalAmount(goal, amount)}`;
}

export type GoalsSummary = {
  totalSaved: number;
  totalTarget: number;
  moneyPercent: number;
  moneyGoalsCount: number;
  otherGoalsCount: number;
  activeGoalsCount: number;
  completedGoalsCount: number;
  averageProgress: number;
};

export function computeGoalsSummary(goals: Goal[]): GoalsSummary {
  const moneyGoals = goals.filter((g) => g.kind === "money");
  const totalSaved = moneyGoals.reduce((sum, g) => sum + g.current, 0);
  const totalTarget = moneyGoals.reduce((sum, g) => sum + g.target, 0);
  const completedGoalsCount = goals.filter((g) => goalPercent(g) >= 100).length;
  const averageProgress = goals.length
    ? Math.round(goals.reduce((sum, g) => sum + goalPercent(g), 0) / goals.length)
    : 0;

  return {
    totalSaved,
    totalTarget,
    moneyPercent: totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0,
    moneyGoalsCount: moneyGoals.length,
    otherGoalsCount: goals.length - moneyGoals.length,
    activeGoalsCount: goals.length - completedGoalsCount,
    completedGoalsCount,
    averageProgress,
  };
}

export function pickNextGoal(goals: Goal[]): Goal | null {
  const upcoming = [...goals]
    .filter((g) => goalPercent(g) < 100)
    .sort((a, b) => new Date(a.target_date).getTime() - new Date(b.target_date).getTime());
  return upcoming[0] ?? null;
}
