"use client";

import * as React from "react";
import { GoalsSummaryBar } from "@/components/goals/goals-summary-bar";
import { GoalRow } from "@/components/goals/goal-row";
import { NextGoalCard } from "@/components/goals/next-goal-card";
import { RecentContributionsCard } from "@/components/goals/recent-contributions-card";
import { AddGoalDialog } from "@/components/goals/add-goal-dialog";
import { pickNextGoal, type Contribution, type Goal } from "@/lib/goals-data";

export function GoalsPageContent({
  initialGoals,
  initialContributions,
}: {
  initialGoals: Goal[];
  initialContributions: Contribution[];
}) {
  const [goals, setGoals] = React.useState(initialGoals);
  const [contributions, setContributions] = React.useState(initialContributions);

  const addGoal = (goal: Goal) => setGoals((prev) => [goal, ...prev]);
  const updateGoal = (goal: Goal) =>
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? goal : g)));
  const removeGoal = (id: string) => setGoals((prev) => prev.filter((g) => g.id !== id));
  const addContribution = (contribution: Contribution) =>
    setContributions((prev) => [contribution, ...prev]);

  if (goals.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-dashed border-border p-12 text-center">
        <p className="font-medium">No goals yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Set your first goal to start tracking progress toward it.
        </p>
        <div className="mt-5">
          <AddGoalDialog onAdded={addGoal} />
        </div>
      </div>
    );
  }

  return (
    <>
      <GoalsSummaryBar goals={goals} onAddGoal={addGoal} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="space-y-4">
          {goals.map((goal) => (
            <GoalRow
              key={goal.id}
              goal={goal}
              onUpdated={updateGoal}
              onDeleted={removeGoal}
              onLogged={addContribution}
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
