import { ArrowUpDown, SlidersHorizontal, ChevronDown } from "lucide-react";
import { AddBudgetDialog } from "@/components/budget/add-budget-dialog";
import { MonthPicker } from "@/components/month-picker";
import type { BudgetCategoryRow } from "@/lib/budget-data";
import type { MonthKey } from "@/lib/month";

export function BudgetToolbar({
  existingNames,
  onAddBudget,
  focusedMonth,
  calendarMonth,
}: {
  existingNames: string[];
  onAddBudget: (budget: BudgetCategoryRow) => void;
  focusedMonth: MonthKey;
  calendarMonth: MonthKey;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <MonthPicker focused={focusedMonth} calendar={calendarMonth} />
        <button
          type="button"
          aria-label="Sort"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <ArrowUpDown className="h-4.5 w-4.5 text-foreground/70" />
        </button>
        <button
          type="button"
          className="flex h-11 items-center gap-1.5 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          Sort by: Default
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Filters"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <SlidersHorizontal className="h-4.5 w-4.5 text-foreground/70" />
        </button>
      </div>

      <AddBudgetDialog existingNames={existingNames} onAdded={onAddBudget} />
    </div>
  );
}
