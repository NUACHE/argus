import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { iconForCategory } from "@/lib/categories";
import { formatCurrency, DISPLAY_CURRENCY } from "@/lib/currency";
import type { ExpenseRanking } from "@/lib/budget-data";

export function MostExpensesCard({
  items,
  monthLabel = "This month",
}: {
  items: ExpenseRanking[];
  monthLabel?: string;
}) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Most expenses</h2>
        <span className="rounded-full border border-border px-4 py-1.5 text-xs font-medium text-foreground/70">
          {monthLabel}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No expenses recorded yet in {monthLabel}.
        </p>
      ) : (
        <ul className="mt-4 space-y-1">
          {items.map((item) => {
            const Icon = iconForCategory(item.name);
            const isPositiveChange = (item.changePercent ?? 0) >= 0;

            return (
              <li
                key={item.name}
                className="flex items-center justify-between rounded-2xl px-2 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="font-bold">{formatCurrency(item.amount, DISPLAY_CURRENCY)}</p>
                    <p className="text-sm text-muted-foreground">{item.name}</p>
                  </div>
                </div>

                {item.changePercent === null ? (
                  <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold text-muted-foreground">
                    New
                  </span>
                ) : (
                  <span
                    className={cn(
                      "flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-semibold",
                      isPositiveChange
                        ? "bg-destructive/10 text-destructive"
                        : "bg-success-foreground text-success"
                    )}
                  >
                    {isPositiveChange ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {Math.abs(item.changePercent).toFixed(1)}%
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
