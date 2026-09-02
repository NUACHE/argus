import { AlertTriangle, Info, Sparkles, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Insight } from "@/lib/analytics-data";

const toneConfig: Record<Insight["tone"], { icon: typeof TrendingUp; className: string }> = {
  positive: { icon: TrendingUp, className: "bg-success-foreground text-success" },
  warning: { icon: AlertTriangle, className: "bg-amber-100 text-amber-700" },
  neutral: { icon: Info, className: "bg-secondary text-foreground/70" },
};

export function InsightsCard({ insights }: { insights: Insight[] }) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <h2 className="text-lg font-bold">Insights</h2>
      </div>

      {insights.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Not enough transaction history yet to generate insights.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {insights.map((insight) => {
            const { icon: Icon, className } = toneConfig[insight.tone];
            return (
              <li key={insight.text} className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    className
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <p className="pt-1 text-sm text-foreground/80">{insight.text}</p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
