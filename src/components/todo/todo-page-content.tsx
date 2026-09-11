"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TodoListsRail } from "@/components/todo/todo-lists-rail";
import { TodoItemRow } from "@/components/todo/todo-item-row";
import { AddTodoInput } from "@/components/todo/add-todo-input";
import { NotificationsBanner } from "@/components/todo/notifications-banner";
import { createClient } from "@/lib/supabase/client";
import { REMINDER_FIRED_EVENT } from "@/lib/reminder-sound";
import {
  applyReorder,
  itemsForList,
  nextSortOrder,
  normalizePriority,
  type TodoItem,
  type TodoList,
} from "@/lib/todo-data";

export function TodoPageContent({
  initialLists,
  initialItems,
}: {
  initialLists: TodoList[];
  initialItems: TodoItem[];
}) {
  const [lists, setLists] = React.useState(initialLists);
  const [items, setItems] = React.useState(initialItems);
  const [selectedListId, setSelectedListId] = React.useState<string | null>(
    initialLists[0]?.id ?? null
  );
  const [showCompleted, setShowCompleted] = React.useState(false);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = React.useState<string | null>(null);

  const addList = (list: TodoList) => setLists((prev) => [...prev, list]);
  const deleteList = (id: string) => {
    setLists((prev) => prev.filter((l) => l.id !== id));
    setItems((prev) => prev.filter((i) => i.list_id !== id));
    setSelectedListId((prev) => (prev === id ? null : prev));
  };

  React.useEffect(() => {
    const onFired = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id;
      if (!id) return;
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, reminder_sent: true } : item))
      );
    };
    window.addEventListener(REMINDER_FIRED_EVENT, onFired);
    return () => window.removeEventListener(REMINDER_FIRED_EVENT, onFired);
  }, []);

  const addItem = (item: TodoItem) => setItems((prev) => [...prev, item]);
  const updateItem = (item: TodoItem) =>
    setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
  const deleteItem = (id: string) =>
    setItems((prev) => prev.filter((i) => i.id !== id && i.parent_id !== id));

  const applyUpdates = (updates: Pick<TodoItem, "id" | "priority" | "sort_order">[]) => {
    if (updates.length === 0) return;
    setItems((prev) =>
      prev.map((item) => {
        const next = updates.find((row) => row.id === item.id);
        return next ? { ...item, ...next } : item;
      })
    );
  };

  const persistUpdates = async (updates: Pick<TodoItem, "id" | "priority" | "sort_order">[]) => {
    applyUpdates(updates);
    try {
      const supabase = createClient();
      await Promise.all(
        updates.map((row) =>
          supabase
            .from("todo_items")
            .update({ priority: row.priority, sort_order: row.sort_order })
            .eq("id", row.id)
        )
      );
    } catch {
      // Local order already updated.
    }
  };

  const addTopLevelItem = async (title: string) => {
    if (!selectedListId) return;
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
          list_id: selectedListId,
          title,
          sort_order: nextSortOrder(items, selectedListId, null),
        })
        .select()
        .single();

      if (data) {
        addItem({
          ...(data as TodoItem),
          priority: normalizePriority((data as TodoItem).priority),
          sort_order: (data as TodoItem).sort_order ?? 0,
        });
      }
    } catch {
      // Supabase isn't configured — nothing to add locally without an id.
    }
  };

  const dropItemOn = (targetId: string) => {
    if (!draggingId || draggingId === targetId || !selectedListId) return;
    const active = itemsForList(items, selectedListId).filter((item) => !item.is_done);
    const toIndex = active.findIndex((item) => item.id === targetId);
    const updates = applyReorder(active, draggingId, toIndex);
    void persistUpdates(updates);
    setDraggingId(null);
    setDropTargetId(null);
  };

  if (lists.length === 0) {
    return (
      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <NotificationsBanner />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <TodoListsRail
            lists={lists}
            items={items}
            selectedListId={selectedListId}
            onSelect={setSelectedListId}
            onListAdded={addList}
            onListDeleted={deleteList}
          />
          <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="font-medium">No lists yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a list on the left to start adding things to do.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const selectedList = lists.find((l) => l.id === selectedListId);
  const allTopLevel = selectedListId ? itemsForList(items, selectedListId) : [];
  const active = allTopLevel.filter((i) => !i.is_done);
  const completed = allTopLevel.filter((i) => i.is_done);

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <NotificationsBanner />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <TodoListsRail
          lists={lists}
          items={items}
          selectedListId={selectedListId}
          onSelect={setSelectedListId}
          onListAdded={addList}
          onListDeleted={deleteList}
        />

        <div className="lg:border-l lg:border-border/60 lg:pl-6">
          {selectedList ? (
            <>
              <h2 className="text-lg font-bold">{selectedList.name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Drag the handle to reorder, or tag High / Medium to move a task up.
              </p>

              <AddTodoInput placeholder="Add a task" onAdd={addTopLevelItem} className="mt-4" />

              <div className="mt-4 space-y-1">
                {active.length === 0 && completed.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    Nothing here yet.
                  </p>
                ) : (
                  active.map((item) => (
                    <TodoItemRow
                      key={item.id}
                      item={item}
                      items={items}
                      reorderable
                      isDragging={draggingId === item.id}
                      isDropTarget={dropTargetId === item.id && draggingId !== item.id}
                      onToggled={updateItem}
                      onDeleted={deleteItem}
                      onStepAdded={addItem}
                      onPriorityChanged={updateItem}
                      onDragStartItem={() => setDraggingId(item.id)}
                      onDragOverItem={() => setDropTargetId(item.id)}
                      onDropOnItem={() => dropItemOn(item.id)}
                      onDragEndItem={() => {
                        setDraggingId(null);
                        setDropTargetId(null);
                      }}
                    />
                  ))
                )}
              </div>

              {completed.length > 0 && (
                <div className="mt-4 border-t border-border/60 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCompleted((v) => !v)}
                    className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    {showCompleted ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Completed ({completed.length})
                  </button>

                  {showCompleted && (
                    <div className="mt-2 space-y-1">
                      {completed.map((item) => (
                        <TodoItemRow
                          key={item.id}
                          item={item}
                          items={items}
                          onToggled={updateItem}
                          onDeleted={deleteItem}
                          onStepAdded={addItem}
                          onPriorityChanged={updateItem}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Select a list to see its tasks.</p>
          )}
        </div>
      </div>
    </Card>
  );
}
