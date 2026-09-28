"use client";

import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { startMonth } from "@/lib/month-actions";
import { formatMonthLabel, type MonthKey } from "@/lib/month";
import { formatCurrency, DISPLAY_CURRENCY } from "@/lib/currency";

export function StartMonthCard({
  newMonth,
  closingMonth,
  spent,
  budgetTotal,
  overBudgetNames,
}: {
  newMonth: MonthKey;
  closingMonth: MonthKey;
  spent: number;
  budgetTotal: number;
  overBudgetNames: string[];
}) {
  const remaining = Math.max(0, budgetTotal - spent);
  const over = spent > budgetTotal && budgetTotal > 0;

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <CalendarPlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold">Start {formatMonthLabel(newMonth)}</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              {formatMonthLabel(closingMonth)} stays in your history. Budgets, accounts, and goals
              carry forward. Spend for {formatMonthLabel(newMonth, "short")} starts at zero.
            </p>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div>
                <dt className="text-muted-foreground">{formatMonthLabel(closingMonth, "short")} spent</dt>
                <dd className="font-semibold">{formatCurrency(spent, DISPLAY_CURRENCY)}</dd>
              </div>
              {budgetTotal > 0 ? (
                <div>
                  <dt className="text-muted-foreground">Left vs budget</dt>
                  <dd className="font-semibold">
                    {over ? "Over" : formatCurrency(remaining, DISPLAY_CURRENCY)}
                  </dd>
                </div>
              ) : null}
              {overBudgetNames.length > 0 ? (
                <div>
                  <dt className="text-muted-foreground">Over budget</dt>
                  <dd className="font-semibold">{overBudgetNames.join(", ")}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        <Button
          className="h-11 shrink-0 rounded-full px-5"
          onClick={() => void startMonth(newMonth)}
        >
          Start {formatMonthLabel(newMonth, "short")}
        </Button>
      </div>
    </Card>
  );
}
