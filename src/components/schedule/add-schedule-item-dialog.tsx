"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScheduleItemFormDialog } from "@/components/schedule/schedule-item-form-dialog";
import type { DayOfWeek, ScheduleItem } from "@/lib/schedule-data";

export function AddScheduleItemDialog({
  day,
  onAdded,
}: {
  day: DayOfWeek;
  onAdded: (item: ScheduleItem) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} className="h-10 rounded-full px-4 text-sm font-medium">
        <Plus className="h-4 w-4" />
        Add block
      </Button>
      <ScheduleItemFormDialog open={open} onOpenChange={setOpen} day={day} onSaved={onAdded} />
    </>
  );
}
