"use client";

import * as React from "react";
import { Bell, ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { AddTodoInput } from "@/components/todo/add-todo-input";
import { ReminderDialog } from "@/components/todo/reminder-dialog";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { formatReminderTime, type TodoItem, type TodoItemWithSteps } from "@/lib/todo-data";

export function TodoItemRow({
  item,
  onToggled,
  onDeleted,
  onStepAdded,
}: {
  item: TodoItemWithSteps;
  onToggled: (item: TodoItem) => void;
  onDeleted: (id: string) => void;
  onStepAdded: (step: TodoItem) => void;
}) {
  const [expanded, setExpanded] = React.useState(item.steps.length > 0);
  const [reminderOpen, setReminderOpen] = React.useState(false);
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

  const addStep = async (title: string) => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("todo_items")
        .insert({ user_id: user.id, list_id: item.list_id, parent_id: item.id, title })
        .select()
        .single();

      if (data) onStepAdded(data as TodoItem);
    } catch {
      // Supabase isn't configured — nothing to add locally without an id.
    }
  };

  return (
    <div>
      <div className="group flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-accent">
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
          onClick={() => remove(item.id)}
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
                onClick={() => remove(step.id)}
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
