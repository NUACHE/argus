import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";
import { TrendChart } from "@/components/analytics/trend-chart";
import { CategoryBreakdownCard } from "@/components/analytics/category-breakdown-card";
import { InsightsCard } from "@/components/analytics/insights-card";
import { createClient } from "@/lib/supabase/server";
import { spendByCategory, type ExpenseTx } from "@/lib/budget-data";
import {
  computeAnalyticsSummary,
  computeCategorySpend,
  computeInsights,
  sumPeriod,
} from "@/lib/analytics-data";
import { buildMonthlyTrend, type TrendTx } from "@/lib/trends";
import type { CurrencyCode } from "@/lib/currency";

const DISPLAY_MONTHS = 12;

export default async function AnalyticsPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let schemaMissing = false;
  let trend: ReturnType<typeof buildMonthlyTrend> = [];
  let currentTotals = { income: 0, expense: 0 };
  let previousTotals = { income: 0, expense: 0 };
  let categorySpend: ReturnType<typeof computeCategorySpend> = [];

  if (configured) {
    const supabase = await createClient();

    const now = new Date();
    const startOfWindow = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (DISPLAY_MONTHS * 2 - 1), 1)
    );
    const startOfCurrentPeriod = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (DISPLAY_MONTHS - 1), 1)
    );

    const { data, error } = await supabase
      .from("transactions")
      .select("occurred_at, amount, category, transfer_group_id, assets(currency)")
      .gte("occurred_at", startOfWindow.toISOString());

    if (error) {
      schemaMissing = true;
    } else {
      type TxRow = {
        occurred_at: string;
        amount: number;
        category: string;
        transfer_group_id: string | null;
        assets: { currency: string } | null;
      };
      const rows = (data ?? []) as unknown as TxRow[];

      const toTrendTx = (row: TxRow): TrendTx => ({
        occurred_at: row.occurred_at,
        amount: row.amount,
        currency: (row.assets?.currency as CurrencyCode) ?? "GHS",
        transfer_group_id: row.transfer_group_id,
      });

      const trend24 = buildMonthlyTrend(rows.map(toTrendTx), DISPLAY_MONTHS * 2, now);
      previousTotals = sumPeriod(trend24.slice(0, DISPLAY_MONTHS));
      trend = trend24.slice(DISPLAY_MONTHS);
      currentTotals = sumPeriod(trend);

      const toExpenseTx = (row: TxRow): ExpenseTx => ({
        category: row.category,
        amount: row.amount,
        currency: (row.assets?.currency as CurrencyCode) ?? "GHS",
      });
      const currentExpenseRows = rows.filter(
        (r) => !r.transfer_group_id && r.occurred_at >= startOfCurrentPeriod.toISOString()
      );
      categorySpend = computeCategorySpend(spendByCategory(currentExpenseRows.map(toExpenseTx)));
    }
  }

  if (!configured || schemaMissing) {
    return (
      <>
        <DashboardHeader title="Analytics" subtitle="Deep dive into your financial trends" />
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      </>
    );
  }

  const analyticsSummary = computeAnalyticsSummary(currentTotals, previousTotals);
  const insights = computeInsights(currentTotals, previousTotals, categorySpend);

  return (
    <>
      <DashboardHeader title="Analytics" subtitle="Deep dive into your financial trends" />
      <AnalyticsToolbar />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {analyticsSummary.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <TrendChart data={trend} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <CategoryBreakdownCard categorySpend={categorySpend} totalExpense={currentTotals.expense} />
        <InsightsCard insights={insights} />
      </div>
    </>
  );
}
