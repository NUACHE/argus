import { convert, DISPLAY_CURRENCY, type CurrencyCode } from "@/lib/currency";

export type BudgetStatus = "on-track" | "need-attention" | "over-budget";

export type BudgetCategoryRow = {
  id: string;
  name: string; // the category — matched against transactions.category
  description: string | null; // optional custom title shown on the card
  monthly_limit: number; // always in DISPLAY_CURRENCY (GHS)
};

// A minimal shape of an expense transaction, enough to attribute spend to a
// category in a common currency. `currency` comes from the linked asset.
export type ExpenseTx = {
  category: string;
  amount: number; // signed; only amount < 0 counts as spend
  currency: CurrencyCode;
};

export function spendByCategory(transactions: ExpenseTx[]) {
  const totals: Record<string, number> = {};
  for (const tx of transactions) {
    if (tx.amount >= 0) continue;
    const converted = convert(Math.abs(tx.amount), tx.currency, DISPLAY_CURRENCY);
    totals[tx.category] = (totals[tx.category] ?? 0) + converted;
  }
  return totals;
}

export function budgetStatus(spentPercent: number): BudgetStatus {
  if (spentPercent >= 100) return "over-budget";
  if (spentPercent >= 85) return "need-attention";
  return "on-track";
}

export type BudgetSummary = {
  id: string;
  name: string;
  displayName: string; // description if set, otherwise falls back to the category name
  description: string | null;
  monthlyLimit: number;
  spentAmount: number;
  leftAmount: number;
  spentPercent: number;
  status: BudgetStatus;
};

export function computeBudgetSummaries(
  categories: BudgetCategoryRow[],
  spentThisMonth: Record<string, number>
): BudgetSummary[] {
  return categories.map((cat) => {
    const spentAmount = spentThisMonth[cat.name] ?? 0;
    const spentPercent =
      cat.monthly_limit > 0 ? Math.round((spentAmount / cat.monthly_limit) * 100) : 0;

    return {
      id: cat.id,
      name: cat.name,
      displayName: cat.description?.trim() || cat.name,
      description: cat.description,
      monthlyLimit: cat.monthly_limit,
      spentAmount,
      leftAmount: Math.max(0, cat.monthly_limit - spentAmount),
      spentPercent,
      status: budgetStatus(spentPercent),
    };
  });
}

export function computeMonthlyTotals(summaries: BudgetSummary[]) {
  const total = summaries.reduce((sum, c) => sum + c.monthlyLimit, 0);
  const spent = summaries.reduce((sum, c) => sum + c.spentAmount, 0);
  const spentPercent = total > 0 ? Math.round((spent / total) * 100) : 0;

  return {
    total,
    spent,
    left: Math.max(0, total - spent),
    spentPercent,
    leftPercent: 100 - Math.min(100, spentPercent),
    status: budgetStatus(spentPercent),
  };
}

export type ExpenseRanking = {
  name: string;
  amount: number;
  changePercent: number | null; // null when there's no prior-month spend to compare against
};

export function computeTopExpenses(
  currentMonth: Record<string, number>,
  previousMonth: Record<string, number>,
  limit = 6
): ExpenseRanking[] {
  return Object.entries(currentMonth)
    .map(([name, amount]) => {
      const prior = previousMonth[name] ?? 0;
      const changePercent = prior > 0 ? ((amount - prior) / prior) * 100 : null;
      return { name, amount, changePercent };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}
