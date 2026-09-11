"use client";

import * as React from "react";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { ConfirmDeleteDialog } from "@/components/todo/confirm-delete-dialog";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { remainingCount, type TodoItem, type TodoList } from "@/lib/todo-data";

export function TodoListsRail({
  lists,
  items,
  selectedListId,
  onSelect,
  onListAdded,
  onListDeleted,
}: {
  lists: TodoList[];
  items: TodoItem[];
  selectedListId: string | null;
  onSelect: (id: string) => void;
  onListAdded: (list: TodoList) => void;
  onListDeleted: (id: string) => void;
}) {
  const [newListName, setNewListName] = React.useState("");
  const [pendingDelete, setPendingDelete] = React.useState<TodoList | null>(null);

  const addList = async () => {
    const name = newListName.trim();
    if (!name) return;
    setNewListName("");

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("todo_lists")
        .insert({ user_id: user.id, name })
        .select()
        .single();

      if (data) {
        onListAdded(data as TodoList);
        onSelect(data.id);
      }
    } catch {
      // Supabase isn't configured — nothing to add locally without an id.
    }
  };

  const deleteList = async (id: string) => {
    onListDeleted(id);
    try {
      const supabase = createClient();
      await supabase.from("todo_lists").delete().eq("id", id);
    } catch {
      // Supabase isn't configured — the list is already removed locally.
    }
  };

  return (
    <div className="space-y-1">
      {lists.map((list) => {
        const count = remainingCount(items, list.id);
        return (
          <div
            key={list.id}
            className={cn(
              "group flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              selectedListId === list.id
                ? "bg-primary text-primary-foreground"
                : "text-foreground/80 hover:bg-accent"
            )}
          >
            <button type="button" onClick={() => onSelect(list.id)} className="flex flex-1 items-center gap-2.5 text-left">
              <ListChecks className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{list.name}</span>
              {count > 0 && (
                <span
                  className={cn(
                    "text-xs",
                    selectedListId === list.id ? "text-primary-foreground/80" : "text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-label={`Delete ${list.name}`}
              onClick={() => setPendingDelete(list)}
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-0 group-hover:opacity-100",
                selectedListId === list.id
                  ? "hover:bg-primary-foreground/20"
                  : "hover:bg-secondary text-muted-foreground"
              )}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}

      <div className="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2">
        <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          value={newListName}
          onChange={(e) => setNewListName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addList();
            }
          }}
          placeholder="New list"
          className="h-6 border-0 p-0 shadow-none focus-visible:ring-0"
        />
      </div>

      <ConfirmDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this list?"
        description={
          pendingDelete
            ? items.some((item) => item.list_id === pendingDelete.id)
              ? `"${pendingDelete.name}" and every task in it will be removed.`
              : `"${pendingDelete.name}" will be removed.`
            : ""
        }
        onConfirm={() => {
          if (pendingDelete) void deleteList(pendingDelete.id);
        }}
      />
    </div>
  );
}
