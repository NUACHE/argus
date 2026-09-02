import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StatCard as StatCardType } from "@/lib/data";

export function StatCard({ label, value, cents, change, positive, caption }: StatCardType) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground/80">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border">
          <ArrowUpRight className="h-4 w-4 text-foreground/60" />
        </span>
      </div>

      <p className="mt-5 truncate text-2xl font-bold tracking-tight" title={`${value}${cents}`}>
        {value}
        <span className="text-muted-foreground">{cents}</span>
      </p>

      {change ? (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span
            className={cn(
              "flex items-center gap-0.5 rounded-full px-2 py-1 font-semibold",
              positive
                ? "bg-success-foreground text-success"
                : "bg-destructive/10 text-destructive"
            )}
          >
            {positive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {change}
          </span>
          <span className="text-muted-foreground">{caption ?? "vs last month"}</span>
        </div>
      ) : (
        caption && <p className="mt-3 text-xs text-muted-foreground">{caption}</p>
      )}
    </Card>
  );
}
