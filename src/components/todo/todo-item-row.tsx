"use client";

import * as React from "react";
import { Bell, ChevronDown, ChevronRight, Flag, GripVertical, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AddTodoInput } from "@/components/todo/add-todo-input";
import { ConfirmDeleteDialog } from "@/components/todo/confirm-delete-dialog";
import { ReminderDialog } from "@/components/todo/reminder-dialog";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  applyPriority,
  formatReminderTime,
  nextSortOrder,
  normalizePriority,
  PRIORITY_LABELS,
  type TodoItem,
  type TodoItemWithSteps,
  type TodoPriority,
} from "@/lib/todo-data";

const PRIORITY_BADGE: Record<Exclude<TodoPriority, "none">, string> = {
  high: "bg-destructive/10 text-destructive",
  medium: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
};

export function TodoItemRow({
  item,
  items,
  reorderable = false,
  isDragging = false,
  isDropTarget = false,
  onToggled,
  onDeleted,
  onStepAdded,
  onPriorityChanged,
  onDragStartItem,
  onDragOverItem,
  onDropOnItem,
  onDragEndItem,
}: {
  item: TodoItemWithSteps;
  items: TodoItem[];
  reorderable?: boolean;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onToggled: (item: TodoItem) => void;
  onDeleted: (id: string) => void;
  onStepAdded: (step: TodoItem) => void;
  onPriorityChanged: (item: TodoItem) => void;
  onDragStartItem?: () => void;
  onDragOverItem?: () => void;
  onDropOnItem?: () => void;
  onDragEndItem?: () => void;
}) {
  const [expanded, setExpanded] = React.useState(item.steps.length > 0);
  const [reminderOpen, setReminderOpen] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<{
    id: string;
    title: string;
    kind: "task" | "step";
  } | null>(null);
  const doneSteps = item.steps.filter((s) => s.is_done).length;

  const toggle = async (id: string, is_done: boolean, current: TodoItem) => {
    onToggled({ ...current, is_done });
    try {
      const supabase = createClient();
      await supabase.from("todo_items").update({ is_done }).eq("id", id);
    } catch {
      // Supabase isn't configured — local state already reflects the change.
    }
  };

  const remove = async (id: string) => {
    onDeleted(id);
    try {
      const supabase = createClient();
      await supabase.from("todo_items").delete().eq("id", id);
    } catch {
      // Supabase isn't configured — the row is already removed locally.
    }
  };

  const setPriority = async (priority: TodoPriority) => {
    const next = applyPriority(items, item.id, priority);
    onPriorityChanged({ ...item, ...next });
    try {
      const supabase = createClient();
      await supabase
        .from("todo_items")
        .update({ priority: next.priority, sort_order: next.sort_order })
        .eq("id", item.id);
    } catch {
      // Local order already updated.
    }
  };

  const addStep = async (title: string) => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("todo_items")
        .insert({
          user_id: user.id,
          list_id: item.list_id,
          parent_id: item.id,
          title,
          sort_order: nextSortOrder(items, item.list_id, item.id),
        })
        .select()
        .single();

      if (data) {
        onStepAdded({
          ...(data as TodoItem),
          priority: normalizePriority((data as TodoItem).priority),
          sort_order: (data as TodoItem).sort_order ?? 0,
        });
      }
    } catch {
      // Supabase isn't configured — nothing to add locally without an id.
    }
  };

  return (
    <div>
      <div
        onDragOver={(event) => {
          if (!reorderable) return;
          event.preventDefault();
          onDragOverItem?.();
        }}
        onDrop={(event) => {
          if (!reorderable) return;
          event.preventDefault();
          onDropOnItem?.();
        }}
        className={cn(
          "group flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-accent",
          isDragging && "opacity-40",
          isDropTarget && "ring-1 ring-primary/40 bg-primary/5"
        )}
      >
        {reorderable ? (
          <button
            type="button"
            draggable
            aria-label={`Reorder ${item.title}`}
            onDragStart={(event) => {
              event.dataTransfer.setData("text/plain", item.id);
              event.dataTransfer.effectAllowed = "move";
              onDragStartItem?.();
            }}
            onDragEnd={onDragEndItem}
            className="flex h-5 w-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Collapse steps" : "Expand steps"}
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground",
            item.steps.length === 0 && "invisible"
          )}
        >
          {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        <Checkbox
          checked={item.is_done}
          onCheckedChange={(checked) => toggle(item.id, checked === true, item)}
        />

        <span
          className={cn(
            "flex-1 text-sm",
            item.is_done ? "text-muted-foreground line-through" : "text-foreground"
          )}
        >
          {item.title}
        </span>

        {item.steps.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {doneSteps}/{item.steps.length}
          </span>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Set priority for ${item.title}`}
              className={cn(
                "flex items-center justify-center rounded-full text-xs font-medium",
                item.priority === "none"
                  ? "h-7 w-7 text-muted-foreground opacity-70 hover:bg-secondary sm:opacity-0 sm:group-hover:opacity-100"
                  : cn("gap-1 px-2 py-1", PRIORITY_BADGE[item.priority])
              )}
            >
              <Flag className="h-3 w-3" />
              {item.priority !== "none" ? PRIORITY_LABELS[item.priority] : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup
              value={item.priority}
              onValueChange={(value) => void setPriority(normalizePriority(value))}
            >
              <DropdownMenuRadioItem value="high">High</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="medium">Medium</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="none">None</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {item.remind_at ? (
          <button
            type="button"
            title={formatReminderTime(item.remind_at)}
            aria-label={`Change reminder for ${item.title}`}
            onClick={() => setReminderOpen(true)}
            className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/20"
          >
            <Bell className="h-3 w-3" />
            {formatReminderTime(item.remind_at)}
          </button>
        ) : (
          <button
            type="button"
            aria-label={`Set a reminder for ${item.title}`}
            onClick={() => setReminderOpen(true)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 hover:bg-secondary group-hover:opacity-100"
          >
            <Bell className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          aria-label={`Delete ${item.title}`}
          onClick={() => setPendingDelete({ id: item.id, title: item.title, kind: "task" })}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 hover:bg-secondary group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <ReminderDialog
        open={reminderOpen}
        onOpenChange={setReminderOpen}
        item={item}
        onSaved={onToggled}
      />

      <ConfirmDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={pendingDelete?.kind === "step" ? "Delete this step?" : "Delete this task?"}
        description={
          pendingDelete?.kind === "step"
            ? `"${pendingDelete.title}" will be removed.`
            : item.steps.length > 0
              ? `"${pendingDelete?.title ?? item.title}" and its ${item.steps.length} ${item.steps.length === 1 ? "step" : "steps"} will be removed.`
              : `"${pendingDelete?.title ?? item.title}" will be removed.`
        }
        onConfirm={() => {
          if (pendingDelete) void remove(pendingDelete.id);
        }}
      />

      {expanded && (
        <div className="ml-11 space-y-1 border-l border-border/60 pl-3">
          {item.steps.map((step) => (
            <div key={step.id} className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-accent">
              <Checkbox
                checked={step.is_done}
                onCheckedChange={(checked) => toggle(step.id, checked === true, step)}
              />
              <span
                className={cn(
                  "flex-1 text-sm",
                  step.is_done ? "text-muted-foreground line-through" : "text-foreground"
                )}
              >
                {step.title}
              </span>
              <button
                type="button"
                aria-label={`Delete ${step.title}`}
                onClick={() => setPendingDelete({ id: step.id, title: step.title, kind: "step" })}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 hover:bg-secondary group-hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          <AddTodoInput placeholder="Add a step" onAdd={addStep} className="pt-1" />
        </div>
      )}
    </div>
  );
}
