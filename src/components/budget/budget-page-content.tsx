"use client";

import * as React from "react";
import { BudgetToolbar } from "@/components/budget/budget-toolbar";
import { BudgetFilters } from "@/components/budget/budget-filters";
import { BudgetCategoryCard } from "@/components/budget/budget-category-card";
import { MonthlyBudgetCard } from "@/components/budget/monthly-budget-card";
import { MostExpensesCard } from "@/components/budget/most-expenses-card";
import { AddBudgetDialog } from "@/components/budget/add-budget-dialog";
import {
  computeBudgetSummaries,
  computeMonthlyTotals,
  computeTopExpenses,
  type BudgetCategoryRow,
} from "@/lib/budget-data";
import { formatMonthLabel, type MonthKey } from "@/lib/month";

export function BudgetPageContent({
  initialBudgetCategories,
  spentThisMonth,
  spentPreviousMonth,
  focusedMonth,
  calendarMonth,
}: {
  initialBudgetCategories: BudgetCategoryRow[];
  spentThisMonth: Record<string, number>;
  spentPreviousMonth: Record<string, number>;
  focusedMonth: MonthKey;
  calendarMonth: MonthKey;
}) {
  const [budgetCategories, setBudgetCategories] = React.useState(initialBudgetCategories);

  const addBudget = (budget: BudgetCategoryRow) =>
    setBudgetCategories((prev) => [budget, ...prev]);
  const updateBudget = (budget: BudgetCategoryRow) =>
    setBudgetCategories((prev) => prev.map((b) => (b.id === budget.id ? budget : b)));
  const removeBudget = (id: string) =>
    setBudgetCategories((prev) => prev.filter((b) => b.id !== id));

  const summaries = React.useMemo(
    () => computeBudgetSummaries(budgetCategories, spentThisMonth),
    [budgetCategories, spentThisMonth]
  );
  const monthlyTotals = React.useMemo(() => computeMonthlyTotals(summaries), [summaries]);
  const topExpenses = React.useMemo(
    () => computeTopExpenses(spentThisMonth, spentPreviousMonth),
    [spentThisMonth, spentPreviousMonth]
  );

  const existingNames = budgetCategories.map((b) => b.name);

  if (budgetCategories.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-dashed border-border p-12 text-center">
        <p className="font-medium">No budgets yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Set a monthly limit for a category to start tracking it.
        </p>
        <div className="mt-5">
          <AddBudgetDialog existingNames={existingNames} onAdded={addBudget} />
        </div>
      </div>
    );
  }

  return (
    <>
      <BudgetToolbar
        existingNames={existingNames}
        onAddBudget={addBudget}
        focusedMonth={focusedMonth}
        calendarMonth={calendarMonth}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="space-y-5">
          <BudgetFilters itemCount={summaries.length} />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {summaries.map((summary) => (
              <BudgetCategoryCard
                key={summary.id}
                summary={summary}
                existingNames={existingNames.filter((name) => name !== summary.name)}
                onUpdated={updateBudget}
                onDeleted={removeBudget}
              />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <MonthlyBudgetCard totals={monthlyTotals} monthLabel={formatMonthLabel(focusedMonth, "short")} />
          <MostExpensesCard items={topExpenses} monthLabel={formatMonthLabel(focusedMonth, "short")} />
        </div>
      </div>
    </>
  );
}
