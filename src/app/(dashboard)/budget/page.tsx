import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { BudgetPageContent } from "@/components/budget/budget-page-content";
import { createClient } from "@/lib/supabase/server";
import { spendByCategory, type BudgetCategoryRow, type ExpenseTx } from "@/lib/budget-data";
import type { CurrencyCode } from "@/lib/currency";

export default async function BudgetPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let budgetCategories: BudgetCategoryRow[] = [];
  let spentThisMonth: Record<string, number> = {};
  let spentPreviousMonth: Record<string, number> = {};
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();

    const now = new Date();
    const startOfThisMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const startOfNextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const startOfPrevMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

    const [budgetsResult, txResult] = await Promise.all([
      supabase
        .from("budget_categories")
        .select("id, name, description, monthly_limit")
        .order("name", { ascending: true }),
      supabase
        .from("transactions")
        .select("category, amount, occurred_at, include_in_budget, assets(currency)")
        .lt("amount", 0)
        .gte("occurred_at", startOfPrevMonth.toISOString())
        .lt("occurred_at", startOfNextMonth.toISOString()),
    ]);

    if (budgetsResult.error || txResult.error) {
      schemaMissing = true;
    } else {
      budgetCategories = budgetsResult.data ?? [];

      type TxRow = {
        category: string;
        amount: number;
        occurred_at: string;
        include_in_budget: boolean;
        assets: { currency: string } | null;
      };
      const rows = ((txResult.data ?? []) as unknown as TxRow[]).filter(
        (r) => r.include_in_budget
      );

      const toExpenseTx = (row: TxRow): ExpenseTx => ({
        category: row.category,
        amount: row.amount,
        currency: (row.assets?.currency as CurrencyCode) ?? "USD",
      });

      const thisMonthRows = rows.filter((r) => r.occurred_at >= startOfThisMonth.toISOString());
      const prevMonthRows = rows.filter((r) => r.occurred_at < startOfThisMonth.toISOString());

      spentThisMonth = spendByCategory(thisMonthRows.map(toExpenseTx));
      spentPreviousMonth = spendByCategory(prevMonthRows.map(toExpenseTx));
    }
  }

  return (
    <>
      <DashboardHeader title="Budget" subtitle="Create and track your budgets" />
      {configured && !schemaMissing ? (
        <BudgetPageContent
          initialBudgetCategories={budgetCategories}
          spentThisMonth={spentThisMonth}
          spentPreviousMonth={spentPreviousMonth}
        />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
