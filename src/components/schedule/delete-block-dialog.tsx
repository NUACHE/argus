"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateShort, type DateKey, type ScheduleItem } from "@/lib/schedule-data";

/**
 * Removing a recurring block offers two options: stop it from this date on
 * (history before it is kept), or delete it everywhere including its history.
 * One-off blocks just get a plain confirm.
 */
export function DeleteBlockDialog({
  open,
  onOpenChange,
  item,
  date,
  onEndFromDate,
  onDeleteAll,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ScheduleItem;
  date: DateKey;
  onEndFromDate: () => void;
  onDeleteAll: () => void;
}) {
  const recurring = item.date === null;
  const run = (action: () => void) => () => {
    onOpenChange(false);
    action();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Delete “{item.title}”?</DialogTitle>
          <DialogDescription>
            {recurring
              ? "This block repeats every week. To drop it for just one day, mark it Skipped instead."
              : "This one-off block and anything logged against it will be removed."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {recurring && (
            <Button type="button" className="w-full rounded-full" onClick={run(onEndFromDate)}>
              Remove from {formatDateShort(date)} onward
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            className="w-full rounded-full"
            onClick={run(onDeleteAll)}
          >
            {recurring ? "Delete everywhere, including history" : "Delete"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full rounded-full"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
