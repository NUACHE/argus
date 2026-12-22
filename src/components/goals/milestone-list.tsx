"use client";

import * as React from "react";
import { Check, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { fromDateKey, type DateKey } from "@/lib/dates";
import { milestoneColumns, type Milestone } from "@/lib/goals-data";

function formatDue(key: string) {
  return fromDateKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** A goal's milestones: tick off, add, remove. Changes are saved immediately. */
export function MilestoneList({
  goalId,
  milestones,
  today,
  onChange,
}: {
  goalId: string;
  milestones: Milestone[];
  today: DateKey;
  /** Receives the goal's full, updated milestone list. */
  onChange: (milestones: Milestone[]) => void;
}) {
  const [title, setTitle] = React.useState("");
  const [due, setDue] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const sorted = [...milestones].sort(
    (a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || a.sort_order - b.sort_order
  );

  const run = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(describeUnexpectedError(err));
    }
  };

  const toggle = (m: Milestone) =>
    run(async () => {
      const done_at = m.done_at ? null : new Date().toISOString();
      onChange(milestones.map((x) => (x.id === m.id ? { ...x, done_at } : x)));
      const { error: e } = await createClient().from("goal_milestones").update({ done_at }).eq("id", m.id);
      if (e) {
        onChange(milestones);
        throw new Error(e.message);
      }
    });

  const remove = (m: Milestone) =>
    run(async () => {
      const { error: e } = await createClient().from("goal_milestones").delete().eq("id", m.id);
      if (e) throw new Error(e.message);
      onChange(milestones.filter((x) => x.id !== m.id));
    });

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const text = title.trim();
    if (!text) return;
    void run(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You need to be signed in.");
      const { data, error: e } = await supabase
        .from("goal_milestones")
        .insert({
          user_id: user.id,
          goal_id: goalId,
          title: text,
          due_date: due || null,
          sort_order: milestones.length,
        })
        .select(milestoneColumns)
        .single();
      if (e || !data) throw new Error(e?.message ?? "Couldn't add that milestone.");
      onChange([...milestones, data as Milestone]);
      setTitle("");
      setDue("");
    });
  };

  return (
    <div className="space-y-1.5">
      {sorted.map((m) => {
        const overdue = !m.done_at && m.due_date && m.due_date < today;
        return (
          <div key={m.id} className="group flex items-center gap-2.5 text-sm">
            <button
              type="button"
              onClick={() => void toggle(m)}
              aria-label={m.done_at ? `Mark "${m.title}" not done` : `Mark "${m.title}" done`}
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                m.done_at ? "border-emerald-500 bg-emerald-500 text-white" : "border-border hover:bg-accent"
              )}
            >
              {m.done_at && <Check className="h-3 w-3" strokeWidth={3} />}
            </button>
            <span className={cn("min-w-0 flex-1 truncate", m.done_at && "text-muted-foreground line-through")}>
              {m.title}
            </span>
            {m.due_date && (
              <span
                className={cn(
                  "shrink-0 text-xs",
                  overdue ? "font-semibold text-amber-700 dark:text-amber-400" : "text-muted-foreground"
                )}
              >
                {overdue ? "Overdue · " : ""}
                {formatDue(m.due_date)}
              </span>
            )}
            <button
              type="button"
              onClick={() => void remove(m)}
              aria-label={`Remove "${m.title}"`}
              className="shrink-0 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}

      <form onSubmit={add} className="flex items-center gap-2 pt-1">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a milestone"
          className="h-8 flex-1 text-sm"
        />
        <Input
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          aria-label="Due date"
          className="h-8 w-36 text-sm"
        />
        <button
          type="submit"
          aria-label="Add milestone"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border hover:bg-accent"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
