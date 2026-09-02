"use client";

import * as React from "react";
import { ChevronDown, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

const dropdownFilters = ["Amount", "Currency", "Method", "Category", "Status"];

type TransactionsFiltersProps = {
  itemCount: number;
};

export function TransactionsFilters({ itemCount }: TransactionsFiltersProps) {
  const [incomeActive, setIncomeActive] = React.useState(true);

  const reset = () => setIncomeActive(true);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {incomeActive && (
          <span className="flex h-9 items-center overflow-hidden rounded-full bg-primary text-sm font-medium text-primary-foreground">
            <span className="px-4">Income</span>
            <button
              type="button"
              aria-label="Remove income filter"
              onClick={() => setIncomeActive(false)}
              className={cn(
                "flex h-9 w-9 items-center justify-center border-l border-primary-foreground/25 hover:bg-white/10"
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        )}

        {dropdownFilters.map((label) => (
          <button
            key={label}
            type="button"
            className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground/80 hover:bg-accent"
          >
            {label}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        ))}

        <button
          type="button"
          onClick={reset}
          className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary hover:bg-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset all
        </button>
      </div>

      <p className="text-sm text-muted-foreground">
        {itemCount} {itemCount === 1 ? "item" : "items"}
      </p>
    </div>
  );
}
