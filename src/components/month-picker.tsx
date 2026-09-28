"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { setViewedMonth } from "@/lib/month-actions";
import { addMonthKey, formatMonthLabel, isCalendarMonth, type MonthKey } from "@/lib/month";

export function MonthPicker({
  focused,
  calendar,
}: {
  focused: MonthKey;
  calendar: MonthKey;
}) {
  const label = isCalendarMonth(focused)
    ? "This month"
    : formatMonthLabel(focused, "short");

  const go = (key: MonthKey) => {
    void setViewedMonth(key);
  };

  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground/70">
        <CalendarDays className="h-4.5 w-4.5" />
      </span>
      <div className="flex h-11 items-center rounded-full border border-border bg-card">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => go(addMonthKey(focused, -1))}
          className="flex h-11 w-10 items-center justify-center rounded-l-full text-foreground/70 hover:bg-accent"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-28 px-2 text-center text-sm font-medium">
          {label}
          {!isCalendarMonth(focused) ? null : (
            <span className="ml-1 hidden text-xs font-normal text-muted-foreground sm:inline">
              {formatMonthLabel(focused, "short")}
            </span>
          )}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => go(addMonthKey(focused, 1))}
          disabled={focused >= addMonthKey(calendar, 1)}
          className="flex h-11 w-10 items-center justify-center rounded-r-full text-foreground/70 hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
