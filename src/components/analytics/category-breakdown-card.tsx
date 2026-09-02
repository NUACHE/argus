import { Card } from "@/components/ui/card";
import { formatCurrency, DISPLAY_CURRENCY } from "@/lib/currency";
import type { CategorySpend } from "@/lib/analytics-data";

export function CategoryBreakdownCard({
  categorySpend,
  totalExpense,
}: {
  categorySpend: CategorySpend[];
  totalExpense: number;
}) {
  const maxAmount = Math.max(1, ...categorySpend.map((c) => c.amount));

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Spending by category</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {formatCurrency(totalExpense, DISPLAY_CURRENCY)} spent in the last 12 months
      </p>

      {categorySpend.length === 0 ? (
        <p className="mt-5 text-sm text-muted-foreground">No spending recorded yet.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {categorySpend.map((c) => (
            <li key={c.name}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-medium">{c.name}</span>
                <span className="text-muted-foreground">
                  {formatCurrency(c.amount, DISPLAY_CURRENCY)}
                  <span className="ml-1.5 font-semibold text-foreground">
                    {Math.round((c.amount / totalExpense) * 100)}%
                  </span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(c.amount / maxAmount) * 100}%`,
                    backgroundColor: c.color,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
