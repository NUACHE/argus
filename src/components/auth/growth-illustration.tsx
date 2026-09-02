import { Clock, Coins, Percent, TrendingUp } from "lucide-react";

const bars = [
  { height: "h-32", opacity: "bg-primary/25" },
  { height: "h-52", opacity: "bg-primary/60" },
  { height: "h-64", opacity: "bg-primary" },
  { height: "h-44", opacity: "bg-primary/40" },
];

export function GrowthIllustration() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-secondary/60 p-8">
      <Clock className="absolute left-6 top-6 h-14 w-14 text-primary/10" />
      <Percent className="absolute right-6 top-6 h-16 w-16 text-primary/10" />

      <div className="relative z-10 flex h-72 items-end justify-center gap-5">
        {bars.map((bar, i) => (
          <div key={i} className="relative flex flex-col items-center">
            <span className="absolute -top-5 flex h-9 w-9 items-center justify-center rounded-full bg-card text-primary shadow-sm ring-1 ring-border">
              <Coins className="h-4 w-4" />
            </span>
            <div className={`w-16 rounded-t-2xl ${bar.height} ${bar.opacity}`} />
          </div>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-8 flex justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-card text-primary shadow-lg ring-1 ring-border">
          <TrendingUp className="h-7 w-7" />
        </span>
      </div>
    </div>
  );
}
