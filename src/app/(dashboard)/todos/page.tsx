import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { TodoPageContent } from "@/components/todo/todo-page-content";
import { createClient } from "@/lib/supabase/server";
import type { TodoItem, TodoList } from "@/lib/todo-data";

export default async function TodosPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let lists: TodoList[] = [];
  let items: TodoItem[] = [];
  let schemaMissing = false;
  let schemaError: string | undefined;

  if (configured) {
    const supabase = await createClient();

    const [listsResult, itemsResult] = await Promise.all([
      supabase.from("todo_lists").select("id, name").order("created_at", { ascending: true }),
      supabase
        .from("todo_items")
        .select("id, list_id, parent_id, title, is_done, remind_at, reminder_sent")
        .order("created_at", { ascending: true }),
    ]);

    const queryError = listsResult.error ?? itemsResult.error;
    if (queryError) {
      schemaMissing = true;
      schemaError = queryError.message;
    } else {
      lists = (listsResult.data ?? []) as TodoList[];
      items = (itemsResult.data ?? []) as TodoItem[];
    }
  }

  return (
    <>
      <DashboardHeader title="To-do" subtitle="Things to get done" />
      {configured && !schemaMissing ? (
        <TodoPageContent initialLists={lists} initialItems={items} />
      ) : (
        <SupabaseSetupNotice
          reason={configured ? "schema-missing" : "unconfigured"}
          detail={schemaError}
        />
      )}
    </>
  );
}
