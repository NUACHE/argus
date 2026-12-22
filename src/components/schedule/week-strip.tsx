import { cn } from "@/lib/utils";
import { dayOfWeekFor, fromDateKey, type DateKey } from "@/lib/schedule-data";

export type DayProgress = { rate: number | null; counted: number };

/** Seven dated day buttons, each with a thin bar showing how much of that day got done. */
export function WeekStrip({
  dates,
  selected,
  today,
  progress,
  onSelect,
}: {
  dates: DateKey[];
  selected: DateKey;
  today: DateKey;
  progress: Record<DateKey, DayProgress>;
  onSelect: (date: DateKey) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-1 rounded-3xl bg-secondary p-1">
      {dates.map((date) => {
        const isSelected = date === selected;
        const isToday = date === today;
        const { rate } = progress[date] ?? { rate: null };
        const showBar = date <= today && rate !== null;

        return (
          <button
            key={date}
            type="button"
            onClick={() => onSelect(date)}
            aria-pressed={isSelected}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-[1.25rem] py-2 text-sm transition-colors",
              isSelected
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="text-[11px] font-medium uppercase tracking-wide">
              {dayOfWeekFor(date)}
            </span>
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full text-base font-bold",
                isToday && !isSelected && "ring-2 ring-primary text-foreground"
              )}
            >
              {fromDateKey(date).getDate()}
            </span>
            <span
              className={cn(
                "h-1 w-8 overflow-hidden rounded-full",
                showBar ? (isSelected ? "bg-primary-foreground/25" : "bg-foreground/10") : "bg-transparent"
              )}
            >
              {showBar && (
                <span
                  className={cn("block h-full rounded-full", isSelected ? "bg-primary-foreground" : "bg-emerald-500")}
                  style={{ width: `${Math.round((rate ?? 0) * 100)}%` }}
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
