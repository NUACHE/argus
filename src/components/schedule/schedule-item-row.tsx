"use client";

import * as React from "react";
import {
  CalendarClock,
  Check,
  CircleSlash,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Target,
  Trash2,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScheduleItemFormDialog } from "@/components/schedule/schedule-item-form-dialog";
import { RescheduleDialog } from "@/components/schedule/reschedule-dialog";
import { DeleteBlockDialog } from "@/components/schedule/delete-block-dialog";
import { cn } from "@/lib/utils";
import { useGoalOptions } from "@/components/schedule/goal-options-context";
import {
  colorForScheduleCategory,
  formatDateShort,
  formatTimeRange,
  type DateKey,
  type ScheduleItem,
  type ScheduleLog,
  type ScheduleStatus,
} from "@/lib/schedule-data";

type MarkableStatus = Exclude<ScheduleStatus, "rescheduled">;

export function ScheduleItemRow({
  item,
  date,
  log,
  movedItem,
  isFuture,
  onSetStatus,
  onRescheduled,
  onUndoReschedule,
  onUpdated,
  onEndFromDate,
  onDeleteAll,
}: {
  item: ScheduleItem;
  date: DateKey;
  log: ScheduleLog | null;
  movedItem: ScheduleItem | null;
  /** Future occurrences can be skipped or moved, but not marked done/missed. */
  isFuture: boolean;
  onSetStatus: (status: MarkableStatus | null) => void;
  onRescheduled: (result: { moved: ScheduleItem; log: ScheduleLog }) => void;
  onUndoReschedule: () => void;
  onUpdated: (item: ScheduleItem) => void;
  onEndFromDate: () => void;
  onDeleteAll: () => void;
}) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [rescheduleOpen, setRescheduleOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const color = colorForScheduleCategory(item.category);
  const linkedGoal = useGoalOptions().find((g) => g.id === item.goal_id) ?? null;
  const status = log?.status ?? null;
  const isHighlighted = item.category.toLowerCase() === "project" && !status;
  const settled = status === "skipped" || status === "rescheduled";

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-3 py-3 transition-colors sm:px-4",
        isHighlighted ? "border-transparent" : "border-border/70",
        status === "done" && "border-emerald-500/30 bg-emerald-500/5",
        status === "missed" && "border-destructive/25 bg-destructive/5",
        settled && "border-dashed opacity-60"
      )}
      style={isHighlighted ? { backgroundColor: `${color}14`, borderColor: `${color}66` } : undefined}
    >
      <StatusButton
        status={status}
        color={color}
        disabled={isFuture || settled}
        onClick={() => onSetStatus(status === "done" ? null : "done")}
        title={item.title}
      />

      <span className="hidden w-28 shrink-0 font-mono text-xs text-muted-foreground sm:block">
        {formatTimeRange(item)}
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm",
            isHighlighted ? "font-bold" : "font-semibold",
            (status === "done" || settled) && "line-through decoration-foreground/30"
          )}
        >
          {item.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          <span className="font-mono sm:hidden">{formatTimeRange(item)} · </span>
          {status === "rescheduled" && movedItem?.date
            ? `Moved to ${formatDateShort(movedItem.date)}, ${formatTimeRange(movedItem).split(" – ")[0]}`
            : status === "skipped"
              ? "Skipped"
              : item.rescheduled_from
                ? `Rescheduled${item.sub ? ` · ${item.sub}` : ""}`
                : item.date
                  ? `One-off${item.sub ? ` · ${item.sub}` : ""}`
                  : item.sub}
        </p>
        {linkedGoal && (
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-primary">
            <Target className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {status === "done" ? "Counted toward" : "Counts toward"} {linkedGoal.name}
            </span>
          </p>
        )}
      </div>

      {item.is_flexible && !status && (
        <span className="hidden shrink-0 rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-muted-foreground md:inline-block">
          Flexible
        </span>
      )}

      <span
        className="hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-block"
        style={{ backgroundColor: `${color}1f`, color }}
      >
        {item.category}
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${item.title} options`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 hover:bg-accent"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {status === "rescheduled" ? (
            <>
              <DropdownMenuItem onClick={() => setRescheduleOpen(true)}>
                <CalendarClock className="h-4 w-4" />
                Change new time
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onUndoReschedule}>
                <RotateCcw className="h-4 w-4" />
                Undo reschedule
              </DropdownMenuItem>
            </>
          ) : (
            <>
              {!isFuture && status !== "done" && (
                <DropdownMenuItem onClick={() => onSetStatus("done")}>
                  <Check className="h-4 w-4" />
                  Mark done
                </DropdownMenuItem>
              )}
              {!isFuture && status !== "missed" && (
                <DropdownMenuItem onClick={() => onSetStatus("missed")}>
                  <X className="h-4 w-4" />
                  Mark missed
                </DropdownMenuItem>
              )}
              {status !== "skipped" && (
                <DropdownMenuItem onClick={() => onSetStatus("skipped")}>
                  <CircleSlash className="h-4 w-4" />
                  Skip this time
                </DropdownMenuItem>
              )}
              {!item.date || !item.rescheduled_from ? (
                <DropdownMenuItem onClick={() => setRescheduleOpen(true)}>
                  <CalendarClock className="h-4 w-4" />
                  Reschedule…
                </DropdownMenuItem>
              ) : null}
              {status && (
                <DropdownMenuItem onClick={() => onSetStatus(null)}>
                  <RotateCcw className="h-4 w-4" />
                  Clear status
                </DropdownMenuItem>
              )}
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit block
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ScheduleItemFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        date={date}
        item={item}
        onSaved={onUpdated}
      />
      <RescheduleDialog
        open={rescheduleOpen}
        onOpenChange={setRescheduleOpen}
        item={item}
        date={date}
        movedItem={movedItem}
        onRescheduled={onRescheduled}
      />
      <DeleteBlockDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        item={item}
        date={date}
        onEndFromDate={onEndFromDate}
        onDeleteAll={onDeleteAll}
      />
    </div>
  );
}

function StatusButton({
  status,
  color,
  disabled,
  onClick,
  title,
}: {
  status: ScheduleStatus | null;
  color: string;
  disabled: boolean;
  onClick: () => void;
  title: string;
}) {
  const base =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors disabled:cursor-default";

  if (status === "done") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Mark ${title} as not done`}
        className={cn(base, "border-emerald-500 bg-emerald-500 text-white")}
      >
        <Check className="h-4 w-4" strokeWidth={3} />
      </button>
    );
  }
  if (status === "missed") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Mark ${title} as done`}
        className={cn(base, "border-destructive/60 text-destructive")}
      >
        <X className="h-4 w-4" strokeWidth={3} />
      </button>
    );
  }
  if (status === "skipped" || status === "rescheduled") {
    return (
      <span className={cn(base, "border-dashed border-muted-foreground/40 text-muted-foreground")}>
        {status === "skipped" ? (
          <CircleSlash className="h-3.5 w-3.5" />
        ) : (
          <CalendarClock className="h-3.5 w-3.5" />
        )}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Mark ${title} as done`}
      className={cn(base, "hover:bg-accent disabled:opacity-40")}
      style={{ borderColor: color }}
    />
  );
}
