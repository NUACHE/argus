import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BudgetStatus } from "@/lib/budget-data";

const config: Record<BudgetStatus, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  "on-track": {
    label: "on track",
    className: "bg-success-foreground text-success",
    icon: CheckCircle2,
  },
  "need-attention": {
    label: "need attention",
    className: "bg-amber-100 text-amber-700",
    icon: AlertCircle,
  },
  "over-budget": {
    label: "over budget",
    className: "bg-destructive/10 text-destructive",
    icon: AlertTriangle,
  },
};

export function StatusBadge({ status }: { status: BudgetStatus }) {
  const { label, className, icon: Icon } = config[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
