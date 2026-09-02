import { convert, DISPLAY_CURRENCY, type CurrencyCode } from "@/lib/currency";

// A transaction is only "real" income/expense if it isn't one leg of a
// transfer between the user's own assets — transfers don't change net
// worth, they just move it, so they're excluded from every aggregate here.
export type TrendTx = {
  occurred_at: string;
  amount: number;
  currency: CurrencyCode;
  transfer_group_id: string | null;
};

function toDisplay(amount: number, currency: CurrencyCode) {
  return convert(amount, currency, DISPLAY_CURRENCY);
}

export function sumIncomeExpense(transactions: TrendTx[]) {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.transfer_group_id) continue;
    if (tx.amount > 0) income += toDisplay(tx.amount, tx.currency);
    else if (tx.amount < 0) expense += toDisplay(Math.abs(tx.amount), tx.currency);
  }
  return { income, expense };
}

export type MonthlyTrendPoint = {
  month: string;
  monthKey: string;
  income: number;
  expense: number;
};

function monthKeyOf(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Builds `monthsBack` trailing monthly buckets ending at `endDate`'s month
// (inclusive), summing every non-transfer transaction into the bucket it
// falls in. Buckets outside `transactions`' range are simply zero.
export function buildMonthlyTrend(
  transactions: TrendTx[],
  monthsBack: number,
  endDate: Date = new Date()
): MonthlyTrendPoint[] {
  const points: MonthlyTrendPoint[] = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth() - i, 1));
    points.push({
      month: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      monthKey: monthKeyOf(d),
      income: 0,
      expense: 0,
    });
  }

  const indexByKey = new Map(points.map((p, i) => [p.monthKey, i]));

  for (const tx of transactions) {
    if (tx.transfer_group_id) continue;
    const idx = indexByKey.get(monthKeyOf(new Date(tx.occurred_at)));
    if (idx === undefined) continue;

    const amount = toDisplay(Math.abs(tx.amount), tx.currency);
    if (tx.amount > 0) points[idx].income += amount;
    else if (tx.amount < 0) points[idx].expense += amount;
  }

  return points;
}

// null means "no honest baseline" (e.g. zero prior spend) rather than a
// fabricated number — callers should omit the comparison in that case.
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}
