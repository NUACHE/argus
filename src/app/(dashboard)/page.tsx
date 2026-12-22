import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardToolbar } from "@/components/dashboard/toolbar";
import { StatCard } from "@/components/dashboard/stat-card";
import { MoneyFlowChart } from "@/components/dashboard/money-flow-chart";
import { BudgetDonut } from "@/components/dashboard/budget-donut";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { SavingGoals } from "@/components/dashboard/saving-goals";
import { StartMonthCard } from "@/components/start-month-card";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { createClient } from "@/lib/supabase/server";
import type { Asset } from "@/lib/assets-data";
import {
  computeBudgetSummaries,
  spendByCategory,
  type BudgetCategoryRow,
  type ExpenseTx,
} from "@/lib/budget-data";
import { computeDashboardGoals, computeDashboardSummary, type GoalRow } from "@/lib/dashboard-data";
import { getMonthContext } from "@/lib/month-cookie";
import { formatMonthLabel, monthEndDate, monthRange } from "@/lib/month";
import { buildMonthlyTrend } from "@/lib/trends";
import type { Transaction } from "@/lib/transactions-data";
import type { CurrencyCode } from "@/lib/currency";

const TREND_MONTHS = 6;

export default async function Home() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let schemaMissing = false;
  let assets: Asset[] = [];
  let recentTransactions: Transaction[] = [];
  let spentThisMonth: Record<string, number> = {};
  let trend: ReturnType<typeof buildMonthlyTrend> = [];
  let dashboardGoals: ReturnType<typeof computeDashboardGoals> = [];
  let closingSpent = 0;
  let closingBudgetTotal = 0;
  let overBudgetNames: string[] = [];

  const month = await getMonthContext();
  const focusedRange = monthRange(month.focused);
  const closingRange = monthRange(month.closingMonth);

  if (configured) {
    const supabase = await createClient();

    const startOfTrendWindow = new Date(
      Date.UTC(
        monthEndDate(month.focused).getUTCFullYear(),
        monthEndDate(month.focused).getUTCMonth() - (TREND_MONTHS - 1),
        1
      )
    );

    const [assetsResult, txResult, goalsResult, budgetsResult] = await Promise.all([
      supabase
        .from("assets")
        .select("id, name, category, account, balance, currency, change_percent")
        .order("created_at", { ascending: false }),
      supabase
        .from("transactions")
        .select(
          "id, occurred_at, amount, name, method, category, status, asset_id, include_in_budget, transfer_group_id, assets(name, currency)"
        )
        .gte("occurred_at", startOfTrendWindow.toISOString())
        .order("occurred_at", { ascending: false }),
      supabase
        .from("goals")
        .select("id, name, kind, unit, target, current, target_date")
        .is("area", null), // life goals live on the Goals page, not the money dashboard
      supabase.from("budget_categories").select("id, name, description, monthly_limit"),
    ]);

    if (assetsResult.error || txResult.error || goalsResult.error) {
      schemaMissing = true;
    } else {
      assets = (assetsResult.data ?? []) as Asset[];
      const transactions = (txResult.data ?? []) as unknown as Transaction[];

      recentTransactions = transactions
        .filter(
          (tx) =>
            tx.occurred_at >= focusedRange.start.toISOString() &&
            tx.occurred_at < focusedRange.end.toISOString()
        )
        .slice(0, 5);

      trend = buildMonthlyTrend(
        transactions.map((tx) => ({
          occurred_at: tx.occurred_at,
          amount: tx.amount,
          currency: (tx.assets?.currency as CurrencyCode) ?? "GHS",
          transfer_group_id: tx.transfer_group_id,
        })),
        TREND_MONTHS,
        monthEndDate(month.focused)
      );

      // Unlike the Budget page, this widget represents real cash flow, not
      // budget compliance — so it excludes only transfers, not lump sums the
      // user flagged out of their budget totals (include_in_budget).
      const thisMonthExpenses = transactions.filter(
        (tx) =>
          tx.amount < 0 &&
          !tx.transfer_group_id &&
          tx.occurred_at >= focusedRange.start.toISOString() &&
          tx.occurred_at < focusedRange.end.toISOString()
      );
      const toExpenseTx = (tx: Transaction): ExpenseTx => ({
        category: tx.category,
        amount: tx.amount,
        currency: (tx.assets?.currency as CurrencyCode) ?? "GHS",
      });
      spentThisMonth = spendByCategory(thisMonthExpenses.map(toExpenseTx));

      dashboardGoals = computeDashboardGoals((goalsResult.data ?? []) as GoalRow[]);

      if (month.needsStart && !budgetsResult.error) {
        const closingExpenses = transactions.filter(
          (tx) =>
            tx.amount < 0 &&
            !tx.transfer_group_id &&
            tx.include_in_budget &&
            tx.occurred_at >= closingRange.start.toISOString() &&
            tx.occurred_at < closingRange.end.toISOString()
        );
        const closingSpend = spendByCategory(closingExpenses.map(toExpenseTx));
        const categories = (budgetsResult.data ?? []) as BudgetCategoryRow[];
        const summaries = computeBudgetSummaries(categories, closingSpend);
        closingSpent = summaries.reduce((sum, row) => sum + row.spentAmount, 0);
        closingBudgetTotal = summaries.reduce((sum, row) => sum + row.monthlyLimit, 0);
        overBudgetNames = summaries
          .filter((row) => row.status === "over-budget")
          .map((row) => row.displayName);
        if (categories.length === 0) {
          closingSpent = Object.values(closingSpend).reduce((sum, value) => sum + value, 0);
        }
      }
    }
  }

  if (!configured || schemaMissing) {
    return (
      <>
        <DashboardHeader />
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      </>
    );
  }

  const statCards = computeDashboardSummary(assets, trend);

  return (
    <>
      <DashboardHeader subtitle={`Working in ${formatMonthLabel(month.focused)}`} />
      <DashboardToolbar focusedMonth={month.focused} calendarMonth={month.calendar} />

      {month.needsStart ? (
        <StartMonthCard
          newMonth={month.suggested}
          closingMonth={month.closingMonth}
          spent={closingSpent}
          budgetTotal={closingBudgetTotal}
          overBudgetNames={overBudgetNames}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <MoneyFlowChart data={trend} />
        <BudgetDonut
          spentByCategory={spentThisMonth}
          monthLabel={formatMonthLabel(month.focused, "short")}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <RecentTransactions transactions={recentTransactions} />
        <SavingGoals goals={dashboardGoals} />
      </div>
    </>
  );
}
