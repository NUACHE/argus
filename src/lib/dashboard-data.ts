import { computeBankCashBalance, computeTotalAssets, type Asset } from "@/lib/assets-data";
import { formatCurrency, formatCurrencyParts, DISPLAY_CURRENCY } from "@/lib/currency";
import { percentChange, type MonthlyTrendPoint } from "@/lib/trends";
import type { StatCard } from "@/lib/data";

// `trend` = the trailing months of the money-flow chart; the last point is
// "this month", the one before it is "last month". Reusing the same
// computed series avoids querying/aggregating twice.
export function computeDashboardSummary(assets: Asset[], trend: MonthlyTrendPoint[]): StatCard[] {
  const totalBalance = formatCurrencyParts(computeTotalAssets(assets), DISPLAY_CURRENCY);
  const totalSavings = formatCurrencyParts(computeBankCashBalance(assets), DISPLAY_CURRENCY);

  const thisMonth = trend[trend.length - 1] ?? { income: 0, expense: 0 };
  const lastMonth = trend[trend.length - 2] ?? { income: 0, expense: 0 };

  const incomeChange = percentChange(thisMonth.income, lastMonth.income);
  const expenseChange = percentChange(thisMonth.expense, lastMonth.expense);
  const income = formatCurrencyParts(thisMonth.income, DISPLAY_CURRENCY);
  const expense = formatCurrencyParts(thisMonth.expense, DISPLAY_CURRENCY);

  return [
    {
      label: "Total balance",
      value: totalBalance.whole,
      cents: totalBalance.cents,
    },
    {
      label: "Income",
      value: income.whole,
      cents: income.cents,
      change: incomeChange === null ? undefined : `${Math.abs(incomeChange).toFixed(1)}%`,
      positive: incomeChange === null ? undefined : incomeChange >= 0,
    },
    {
      label: "Expense",
      value: expense.whole,
      cents: expense.cents,
      // For spending, "up" vs last month is the bad direction.
      change: expenseChange === null ? undefined : `${Math.abs(expenseChange).toFixed(1)}%`,
      positive: expenseChange === null ? undefined : expenseChange <= 0,
    },
    {
      label: "Total savings",
      value: totalSavings.whole,
      cents: totalSavings.cents,
      caption: "in Bank & Cash",
    },
  ];
}

export type GoalRow = {
  id: string;
  name: string;
  kind: string; // "money" | "count"
  unit: string | null;
  target: number;
  current: number;
  target_date: string;
};

export type GoalProgress = {
  id: string;
  name: string;
  percent: number;
  targetLabel: string;
};

function formatGoalTarget(goal: GoalRow) {
  if (goal.kind === "money") return formatCurrency(goal.target, DISPLAY_CURRENCY);
  return `${goal.target.toLocaleString()}${goal.unit ? ` ${goal.unit}` : ""}`;
}

// Picks the goals nearest their deadline that aren't complete yet, for the
// Dashboard's compact "Saving goals" widget.
export function computeDashboardGoals(goals: GoalRow[], limit = 3): GoalProgress[] {
  return goals
    .map((goal) => ({
      ...goal,
      percent: goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0,
    }))
    .filter((goal) => goal.percent < 100)
    .sort((a, b) => new Date(a.target_date).getTime() - new Date(b.target_date).getTime())
    .slice(0, limit)
    .map((goal) => ({ id: goal.id, name: goal.name, percent: goal.percent, targetLabel: formatGoalTarget(goal) }));
}
