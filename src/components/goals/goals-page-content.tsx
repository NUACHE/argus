"use client";

import * as React from "react";
import { GoalsSummaryBar } from "@/components/goals/goals-summary-bar";
import { GoalRow } from "@/components/goals/goal-row";
import { NextGoalCard } from "@/components/goals/next-goal-card";
import { RecentContributionsCard } from "@/components/goals/recent-contributions-card";
import { AddGoalDialog } from "@/components/goals/add-goal-dialog";
import { LifeGoalsView } from "@/components/goals/life-goals-view";
import type { LinkedBlock } from "@/components/goals/life-goal-card";
import { cn } from "@/lib/utils";
import { pickNextGoal, type Contribution, type Goal } from "@/lib/goals-data";
import { isLifeGoal } from "@/lib/life-goals";

type Tab = "life" | "money";

export function GoalsPageContent({
  initialGoals,
  initialContributions,
  initialLifeContributions,
  linkedBlocks,
}: {
  initialGoals: Goal[];
  /** Most recent contributions to money goals. */
  initialContributions: Contribution[];
  /** Every contribution to life goals (needed for the period breakdown). */
  initialLifeContributions: Contribution[];
  linkedBlocks: LinkedBlock[];
}) {
  const [tab, setTab] = React.useState<Tab>("life");
  const [goals, setGoals] = React.useState(initialGoals);
  const [contributions, setContributions] = React.useState(initialContributions);
  const [lifeContributions, setLifeContributions] = React.useState(initialLifeContributions);

  const saveGoal = (goal: Goal) =>
    setGoals((prev) =>
      prev.some((g) => g.id === goal.id) ? prev.map((g) => (g.id === goal.id ? goal : g)) : [goal, ...prev]
    );
  const removeGoal = (id: string) => setGoals((prev) => prev.filter((g) => g.id !== id));

  const lifeGoals = goals.filter(isLifeGoal);
  const moneyGoals = goals.filter((g) => !isLifeGoal(g));

  return (
    <>
      <div className="flex w-full max-w-xs gap-1 rounded-full bg-secondary p-1">
        {(
          [
            ["life", "Life goals"],
            ["money", "Money goals"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              "flex-1 rounded-full py-2 text-sm font-medium transition-colors",
              tab === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "life" ? (
        <LifeGoalsView
          goals={lifeGoals}
          contributions={lifeContributions}
          linkedBlocks={linkedBlocks}
          onSaved={saveGoal}
          onDeleted={removeGoal}
          onLogged={(c) => setLifeContributions((prev) => [...prev, c])}
        />
      ) : (
        <MoneyGoals
          goals={moneyGoals}
          contributions={contributions}
          onSaved={saveGoal}
          onDeleted={removeGoal}
          onLogged={(c) => setContributions((prev) => [c, ...prev])}
        />
      )}
    </>
  );
}

function MoneyGoals({
  goals,
  contributions,
  onSaved,
  onDeleted,
  onLogged,
}: {
  goals: Goal[];
  contributions: Contribution[];
  onSaved: (goal: Goal) => void;
  onDeleted: (id: string) => void;
  onLogged: (contribution: Contribution) => void;
}) {
  if (goals.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-3xl border border-dashed border-border p-12 text-center">
        <p className="font-medium">No money goals yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Set a savings goal to start tracking progress toward it.
        </p>
        <div className="mt-5">
          <AddGoalDialog onAdded={onSaved} />
        </div>
      </div>
    );
  }

  return (
    <>
      <GoalsSummaryBar goals={goals} onAddGoal={onSaved} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="space-y-4">
          {goals.map((goal) => (
            <GoalRow
              key={goal.id}
              goal={goal}
              onUpdated={onSaved}
              onDeleted={onDeleted}
              onLogged={onLogged}
            />
          ))}
        </div>

        <div className="space-y-5">
          <NextGoalCard goal={pickNextGoal(goals)} />
          <RecentContributionsCard contributions={contributions} goals={goals} />
        </div>
      </div>
    </>
  );
}
