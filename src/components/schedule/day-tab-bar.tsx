import { cn } from "@/lib/utils";
import { daysOfWeek, type DayOfWeek } from "@/lib/schedule-data";

export function DayTabBar({
  selectedDay,
  onSelect,
}: {
  selectedDay: DayOfWeek;
  onSelect: (day: DayOfWeek) => void;
}) {
  return (
    <div className="flex gap-1 rounded-full bg-secondary p-1">
      {daysOfWeek.map((day) => (
        <button
          key={day}
          type="button"
          onClick={() => onSelect(day)}
          className={cn(
            "flex-1 rounded-full py-2 text-sm font-medium transition-colors",
            selectedDay === day
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {day}
        </button>
      ))}
    </div>
  );
}
