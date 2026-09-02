import { CalendarDays, LayoutGrid, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DashboardToolbar() {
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
          className="flex h-11 items-center rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          This month
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          <LayoutGrid className="h-4 w-4" />
          Manage widgets
        </button>
        <Button className="h-11 rounded-full px-5 text-sm font-medium">
          <Plus className="h-4 w-4" />
          Add new widget
        </Button>
      </div>
    </div>
  );
}
