"use client";

import * as React from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScheduleItemFormDialog } from "@/components/schedule/schedule-item-form-dialog";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { colorForScheduleCategory, formatTimeRange, type ScheduleItem } from "@/lib/schedule-data";

export function ScheduleItemRow({
  item,
  onUpdated,
  onDeleted,
}: {
  item: ScheduleItem;
  onUpdated: (item: ScheduleItem) => void;
  onDeleted: (id: string) => void;
}) {
  const [editOpen, setEditOpen] = React.useState(false);
  const color = colorForScheduleCategory(item.category);
  const isHighlighted = item.category.toLowerCase() === "project";

  const handleDelete = async () => {
    onDeleted(item.id);
    try {
      const supabase = createClient();
      await supabase.from("schedule_items").delete().eq("id", item.id);
    } catch {
      // Supabase isn't configured — the row is already removed locally.
    }
  };

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-4 py-3",
        isHighlighted ? "border-transparent" : "border-border/70"
      )}
      style={isHighlighted ? { backgroundColor: `${color}14`, borderColor: `${color}66` } : undefined}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />

      <span className="w-28 shrink-0 font-mono text-xs text-muted-foreground">
        {formatTimeRange(item)}
      </span>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm", isHighlighted ? "font-bold" : "font-semibold")}>
          {item.title}
        </p>
        {item.sub && <p className="truncate text-xs text-muted-foreground">{item.sub}</p>}
      </div>

      <span
        className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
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
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ScheduleItemFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        day={item.day_of_week}
        item={item}
        onSaved={onUpdated}
      />
    </div>
  );
}
