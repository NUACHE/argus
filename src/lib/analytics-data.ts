import { colorForCategory } from "@/lib/categories";
import { formatCurrencyParts, DISPLAY_CURRENCY } from "@/lib/currency";
import { percentChange, type MonthlyTrendPoint } from "@/lib/trends";
import type { StatCard } from "@/lib/data";

export type PeriodTotals = { income: number; expense: number };

export function sumPeriod(trend: { income: number; expense: number }[]): PeriodTotals {
  return trend.reduce(
    (acc, m) => ({ income: acc.income + m.income, expense: acc.expense + m.expense }),
    { income: 0, expense: 0 }
  );
}

function pctLabel(value: number) {
  return `${Math.abs(value).toFixed(1)}%`;
}

// `current` and `previous` are both real 12-month totals — `previous` may be
// all zero (not enough history yet), in which case percentChange already
// returns null and the comparison badge is simply omitted rather than faked.
export function computeAnalyticsSummary(current: PeriodTotals, previous: PeriodTotals): StatCard[] {
  const netSavings = current.income - current.expense;
  const prevNetSavings = previous.income - previous.expense;
  const savingsRate = current.income > 0 ? (netSavings / current.income) * 100 : 0;
  const prevSavingsRate = previous.income > 0 ? (prevNetSavings / previous.income) * 100 : null;

  const incomeChange = percentChange(current.income, previous.income);
  const expenseChange = percentChange(current.expense, previous.expense);
  const savingsChange =
    previous.income > 0 ? percentChange(netSavings, prevNetSavings) : null;
  const savingsRateChangePts = prevSavingsRate === null ? null : savingsRate - prevSavingsRate;

  const income = formatCurrencyParts(current.income, DISPLAY_CURRENCY);
  const expense = formatCurrencyParts(current.expense, DISPLAY_CURRENCY);
  const net = formatCurrencyParts(netSavings, DISPLAY_CURRENCY);

  return [
    {
      label: "Total income",
      value: income.whole,
      cents: income.cents,
      change: incomeChange === null ? undefined : pctLabel(incomeChange),
      positive: incomeChange === null ? undefined : incomeChange >= 0,
    },
    {
      label: "Total expenses",
      value: expense.whole,
      cents: expense.cents,
      // Spending going up is the bad direction.
      change: expenseChange === null ? undefined : pctLabel(expenseChange),
      positive: expenseChange === null ? undefined : expenseChange <= 0,
    },
    {
      label: "Net savings",
      value: net.whole,
      cents: net.cents,
      change: savingsChange === null ? undefined : pctLabel(savingsChange),
      positive: savingsChange === null ? undefined : savingsChange >= 0,
    },
    {
      label: "Savings rate",
      value: savingsRate.toFixed(1),
      cents: "%",
      change: savingsRateChangePts === null ? undefined : `${Math.abs(savingsRateChangePts).toFixed(1)}pp`,
      positive: savingsRateChangePts === null ? undefined : savingsRateChangePts >= 0,
      caption: savingsRateChangePts === null ? "of income" : undefined,
    },
  ];
}

export type CategorySpend = { name: string; amount: number; color: string };

export function computeCategorySpend(spentByCategory: Record<string, number>, limit = 7): CategorySpend[] {
  return Object.entries(spentByCategory)
    .map(([name, amount]) => ({ name, amount, color: colorForCategory(name) }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

export type Insight = {
  text: string;
  tone: "positive" | "warning" | "neutral";
};

// Real, heuristic-based insights derived from the actual 12-month totals —
// each line is only included when there's genuine data behind it. Returns
// an empty array when there isn't enough transaction history yet.
export function computeInsights(
  current: PeriodTotals,
  previous: PeriodTotals,
  categorySpend: CategorySpend[]
): Insight[] {
  if (current.income === 0 && current.expense === 0) return [];

  const insights: Insight[] = [];
  const netSavings = current.income - current.expense;

  if (current.income > 0) {
    const savingsRate = (netSavings / current.income) * 100;
    const prevSavingsRate =
      previous.income > 0 ? ((previous.income - previous.expense) / previous.income) * 100 : null;
    const delta = prevSavingsRate === null ? null : savingsRate - prevSavingsRate;

    insights.push({
      text:
        delta === null
          ? `Your savings rate is ${savingsRate.toFixed(1)}% of income over the last 12 months.`
          : `Your savings rate is ${savingsRate.toFixed(1)}%, ${delta >= 0 ? "up" : "down"} ${Math.abs(delta).toFixed(1)} points from the prior year.`,
      tone: savingsRate < 0 ? "warning" : savingsRate >= 15 ? "positive" : "neutral",
    });
  }

  const expenseChange = previous.expense > 0 ? percentChange(current.expense, previous.expense) : null;
  if (expenseChange !== null) {
    insights.push({
      text: `Your spending is ${expenseChange >= 0 ? "up" : "down"} ${Math.abs(expenseChange).toFixed(1)}% compared to the same period last year.`,
      tone: expenseChange > 0 ? "warning" : "positive",
    });
  }

  if (categorySpend.length > 0 && current.expense > 0) {
    const top = categorySpend[0];
    const pct = Math.round((top.amount / current.expense) * 100);
    insights.push({
      text: `${top.name} is your biggest expense, accounting for ${pct}% of total spending.`,
      tone: "neutral",
    });
  }

  const incomeChange = previous.income > 0 ? percentChange(current.income, previous.income) : null;
  if (incomeChange !== null) {
    insights.push({
      text: `Your income is ${incomeChange >= 0 ? "up" : "down"} ${Math.abs(incomeChange).toFixed(1)}% year over year.`,
      tone: incomeChange >= 0 ? "positive" : "warning",
    });
  }

  return insights.slice(0, 4);
}

export type { MonthlyTrendPoint };
