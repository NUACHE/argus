"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GoalFormDialog } from "@/components/goals/goal-form-dialog";
import type { Goal } from "@/lib/goals-data";

export function AddGoalDialog({ onAdded }: { onAdded: (goal: Goal) => void }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} className="h-11 rounded-full px-5 text-sm font-medium">
        <Plus className="h-4 w-4" />
        Add new goal
      </Button>
      <GoalFormDialog open={open} onOpenChange={setOpen} onSaved={onAdded} />
    </>
  );
}
