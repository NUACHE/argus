import {
  ArrowLeftRight,
  BarChart2,
  CircleDollarSign,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

function FeaturePill({
  icon: Icon,
  label,
  className,
}: {
  icon: LucideIcon;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center", className)}>
      <span className="z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
        <Icon className="h-5 w-5" />
      </span>
      <span className="-ml-4 flex h-10 items-center whitespace-nowrap rounded-full border border-border bg-card pl-7 pr-5 text-sm font-medium shadow-sm">
        {label}
      </span>
    </div>
  );
}

export function FeaturePills() {
  return (
    <div className="relative hidden h-56 sm:block">
      <FeaturePill
        icon={Wallet}
        label="Manage your finances"
        className="absolute left-0 top-0"
      />
      <FeaturePill
        icon={ArrowLeftRight}
        label="Track transactions"
        className="absolute left-[42%] top-14"
      />
      <FeaturePill
        icon={CircleDollarSign}
        label="Create budgets"
        className="absolute left-[20%] top-28"
      />
      <FeaturePill
        icon={Target}
        label="Achieve saving goals"
        className="absolute left-0 top-[11rem]"
      />
      <FeaturePill
        icon={BarChart2}
        label="View analytics"
        className="absolute left-[48%] top-[10rem]"
      />
    </div>
  );
}
