import { LayoutGrid, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthPicker } from "@/components/month-picker";
import type { MonthKey } from "@/lib/month";

export function DashboardToolbar({
  focusedMonth,
  calendarMonth,
}: {
  focusedMonth: MonthKey;
  calendarMonth: MonthKey;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <MonthPicker focused={focusedMonth} calendar={calendarMonth} />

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
