"use client";

import * as React from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CircularProgress } from "@/components/budget/circular-progress";
import { StatusBadge } from "@/components/budget/status-badge";
import { BudgetFormDialog } from "@/components/budget/budget-form-dialog";
import { formatCurrencyCompact, formatCurrencyParts, DISPLAY_CURRENCY } from "@/lib/currency";
import { createClient } from "@/lib/supabase/client";
import type { BudgetCategoryRow, BudgetSummary } from "@/lib/budget-data";

export function BudgetCategoryCard({
  summary,
  existingNames,
  onUpdated,
  onDeleted,
}: {
  summary: BudgetSummary;
  existingNames: string[];
  onUpdated: (budget: BudgetCategoryRow) => void;
  onDeleted: (id: string) => void;
}) {
  const [editOpen, setEditOpen] = React.useState(false);
  const { id, name, displayName, description, spentPercent, spentAmount, leftAmount, monthlyLimit, status } =
    summary;
  const spent = formatCurrencyParts(spentAmount, DISPLAY_CURRENCY);
  const left = formatCurrencyParts(leftAmount, DISPLAY_CURRENCY);

  const handleDelete = async () => {
    onDeleted(id);
    try {
      const supabase = createClient();
      await supabase.from("budget_categories").delete().eq("id", id);
    } catch {
      // Supabase isn't configured — the card is already removed locally.
    }
  };

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">{displayName}</h3>
          {displayName !== name && (
            <p className="text-xs text-muted-foreground">{name}</p>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${displayName} options`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground/60 hover:bg-accent"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-4 flex items-center gap-5">
        <CircularProgress
          percent={Math.min(100, spentPercent)}
          size={96}
          strokeWidth={8}
          defaultContent={
            <div className="w-16 text-center leading-tight">
              <p className="truncate text-[10px] text-muted-foreground">{spentPercent}% spent</p>
              <p className="truncate text-sm font-bold" title={`${spent.whole}${spent.cents}`}>
                {formatCurrencyCompact(spentAmount, DISPLAY_CURRENCY)}
              </p>
            </div>
          }
          hoverContent={
            <div className="w-16 text-center leading-tight">
              <p className="truncate text-[10px] text-muted-foreground">Left</p>
              <p className="truncate text-sm font-bold" title={`${left.whole}${left.cents}`}>
                {formatCurrencyCompact(leftAmount, DISPLAY_CURRENCY)}
              </p>
            </div>
          }
        />

        <div>
          <p className="text-sm text-muted-foreground">Left</p>
          <p className="text-2xl font-bold tracking-tight">
            {left.whole}
            <span className="text-muted-foreground">{left.cents}</span>
            <span className="text-sm font-medium text-primary">
              /{DISPLAY_CURRENCY} {monthlyLimit.toLocaleString()}
            </span>
          </p>
          <div className="mt-2">
            <StatusBadge status={status} />
          </div>
        </div>
      </div>

      <BudgetFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        budget={{ id, name, description, monthly_limit: monthlyLimit }}
        existingNames={existingNames}
        onSaved={onUpdated}
      />
    </Card>
  );
}
