import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { convertedAmountLabel, formatCurrency } from "@/lib/currency";
import { categoryColors, categoryIcons, type Asset } from "@/lib/assets-data";

export function TopMoversCard({ assets }: { assets: Asset[] }) {
  const topMovers = [...assets]
    .sort((a, b) => Math.abs(b.change_percent) - Math.abs(a.change_percent))
    .slice(0, 5);

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Top movers</h2>
        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-medium hover:bg-accent"
        >
          This month
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      <ul className="mt-4 space-y-1">
        {topMovers.map((asset) => {
          const Icon = categoryIcons[asset.category];
          const color = categoryColors[asset.category];
          const isPositive = asset.change_percent >= 0;
          const converted = convertedAmountLabel(asset.balance, asset.currency);

          return (
            <li
              key={asset.id}
              className="flex items-center justify-between rounded-2xl px-2 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${color}1f`, color }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="leading-tight">
                  <p className="font-bold">
                    {formatCurrency(asset.balance, asset.currency)}
                    {converted && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        ({converted})
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">{asset.name}</p>
                </div>
              </div>

              <span
                className={cn(
                  "flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-semibold",
                  isPositive
                    ? "bg-success-foreground text-success"
                    : "bg-destructive/10 text-destructive"
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {Math.abs(asset.change_percent)}%
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
