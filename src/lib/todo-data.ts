export type TodoList = {
  id: string;
  name: string;
};

export type TodoItem = {
  id: string;
  list_id: string;
  parent_id: string | null;
  title: string;
  is_done: boolean;
  remind_at: string | null;
  reminder_sent: boolean;
};

export function formatReminderTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export type TodoItemWithSteps = TodoItem & { steps: TodoItem[] };

// Top-level items for a list (parent_id === null), each with its own
// sub-items ("steps") attached — one level of nesting, not deeper.
export function itemsForList(items: TodoItem[], listId: string): TodoItemWithSteps[] {
  const inList = items.filter((i) => i.list_id === listId);
  const topLevel = inList.filter((i) => !i.parent_id);
  return topLevel.map((item) => ({
    ...item,
    steps: inList.filter((i) => i.parent_id === item.id),
  }));
}

export function remainingCount(items: TodoItem[], listId: string) {
  return items.filter((i) => i.list_id === listId && !i.is_done).length;
}
