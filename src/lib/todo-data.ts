export type TodoList = {
  id: string;
  name: string;
};

export type TodoPriority = "high" | "medium" | "none";

export type TodoItem = {
  id: string;
  list_id: string;
  parent_id: string | null;
  title: string;
  is_done: boolean;
  remind_at: string | null;
  reminder_sent: boolean;
  priority: TodoPriority;
  sort_order: number;
};

export const PRIORITY_RANK: Record<TodoPriority, number> = {
  high: 0,
  medium: 1,
  none: 2,
};

export const PRIORITY_LABELS: Record<TodoPriority, string> = {
  high: "High",
  medium: "Medium",
  none: "None",
};

export function normalizePriority(value: string | null | undefined): TodoPriority {
  if (value === "high" || value === "medium") return value;
  return "none";
}

export function compareTodoItems(a: TodoItem, b: TodoItem) {
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (byPriority !== 0) return byPriority;
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  return a.title.localeCompare(b.title);
}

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
  const topLevel = inList.filter((i) => !i.parent_id).sort(compareTodoItems);
  return topLevel.map((item) => ({
    ...item,
    steps: inList.filter((i) => i.parent_id === item.id).sort(compareTodoItems),
  }));
}

export function remainingCount(items: TodoItem[], listId: string) {
  return items.filter((i) => i.list_id === listId && !i.is_done).length;
}

export function nextSortOrder(
  items: TodoItem[],
  listId: string,
  parentId: string | null,
  priority: TodoPriority = "none"
) {
  const siblings = items.filter(
    (item) => item.list_id === listId && item.parent_id === parentId && item.priority === priority
  );
  return siblings.reduce((max, item) => Math.max(max, item.sort_order), -1) + 1;
}

export function applyPriority(
  items: TodoItem[],
  itemId: string,
  priority: TodoPriority
): Pick<TodoItem, "id" | "priority" | "sort_order"> {
  const current = items.find((item) => item.id === itemId);
  if (!current) return { id: itemId, priority, sort_order: 0 };

  const groupMin = items
    .filter(
      (item) =>
        item.id !== itemId &&
        item.list_id === current?.list_id &&
        item.parent_id === (current?.parent_id ?? null) &&
        !item.is_done &&
        item.priority === priority
    )
    .reduce((min, item) => Math.min(min, item.sort_order), Number.POSITIVE_INFINITY);

  return {
    id: itemId,
    priority,
    sort_order: Number.isFinite(groupMin) ? groupMin - 1 : 0,
  };
}

export function applyReorder(
  ordered: TodoItem[],
  movedId: string,
  toIndex: number
): Pick<TodoItem, "id" | "priority" | "sort_order">[] {
  const next = [...ordered];
  const fromIndex = next.findIndex((item) => item.id === movedId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return [];

  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);

  const above = next[toIndex - 1];
  const below = next[toIndex + 1];
  const priority =
    above && below && above.priority === below.priority
      ? above.priority
      : (above?.priority ?? below?.priority ?? moved.priority);

  const counters: Record<TodoPriority, number> = { high: 0, medium: 0, none: 0 };

  return next.map((item) => {
    const itemPriority = item.id === movedId ? priority : item.priority;
    const sort_order = counters[itemPriority];
    counters[itemPriority] += 1;
    return { id: item.id, priority: itemPriority, sort_order };
  });
}
