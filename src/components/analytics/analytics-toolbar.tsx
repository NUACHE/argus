import { CalendarDays, ChevronDown, FileUp } from "lucide-react";

export function AnalyticsToolbar() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Calendar"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <CalendarDays className="h-[18px] w-[18px] text-foreground/70" />
        </button>
        <button
          type="button"
          className="flex h-11 items-center gap-1.5 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          This year
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="flex h-11 items-center gap-1.5 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          Compare to last year
        </button>
      </div>

      <button
        type="button"
        className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
      >
        <FileUp className="h-4 w-4" />
        Export report
      </button>
    </div>
  );
}
