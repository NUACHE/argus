"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BudgetFormDialog } from "@/components/budget/budget-form-dialog";
import type { BudgetCategoryRow } from "@/lib/budget-data";

export function AddBudgetDialog({
  existingNames,
  onAdded,
}: {
  existingNames: string[];
  onAdded: (budget: BudgetCategoryRow) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="h-11 rounded-full px-5 text-sm font-medium"
      >
        <Plus className="h-4 w-4" />
        Add new budget
      </Button>
      <BudgetFormDialog
        open={open}
        onOpenChange={setOpen}
        existingNames={existingNames}
        onSaved={onAdded}
      />
    </>
  );
}
