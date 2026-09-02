"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ArrowUpDown, CircleSlash, MoreHorizontal, Trash2, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { convertedAmountLabel, formatCurrency, DISPLAY_CURRENCY, type CurrencyCode } from "@/lib/currency";
import {
  colorForCategory,
  formatTxDate,
  statusStyles,
  type Transaction,
  type TxStatus,
} from "@/lib/transactions-data";
import { TransactionsFilters } from "@/components/transactions/transactions-filters";

type SortKey = "occurred_at" | "amount" | "status";
type SortDir = "asc" | "desc";

function SortButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase",
        active ? "text-primary" : "text-muted-foreground"
      )}
    >
      {label}
      <ArrowUpDown className="h-3 w-3" />
    </button>
  );
}

export function TransactionsTable({
  rows,
  onDeleteRow,
}: {
  rows: Transaction[];
  onDeleteRow: (id: string) => void;
}) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = React.useState<SortKey | null>(null);
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const sortedRows = React.useMemo(() => {
    if (!sortKey) return rows;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === "occurred_at") return a.occurred_at.localeCompare(b.occurred_at) * dir;
      if (sortKey === "amount") return (a.amount - b.amount) * dir;
      return a.status.localeCompare(b.status) * dir;
    });
  }, [rows, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const allSelected = selected.size === rows.length && rows.length > 0;
  const someSelected = selected.size > 0 && !allSelected;

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));
  };

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const removeRow = async (row: Transaction) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(row.id);
      return next;
    });
    onDeleteRow(row.id);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      if (row.transfer_group_id) {
        // Removes both legs of the transfer and reverses both balances —
        // refresh so the sibling leg (not in local state under this id)
        // disappears too and every derived total stays correct.
        await supabase.rpc("delete_transfer_and_adjust_assets", {
          p_transfer_group_id: row.transfer_group_id,
          p_user_id: user.id,
        });
        router.refresh();
      } else {
        await supabase.rpc("delete_transaction_and_adjust_asset", {
          p_transaction_id: row.id,
          p_user_id: user.id,
        });
      }
    } catch {
      // Supabase isn't configured — the row is already removed locally.
    }
  };

  if (rows.length === 0) {
    return (
      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <TransactionsFilters itemCount={0} />
        <div className="mt-8 flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
          <p className="font-medium">No transactions yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your first transaction to see it here.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <TransactionsFilters itemCount={rows.length} />

      <Table className="mt-4 min-w-260">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10">
              <Checkbox
                checked={allSelected ? true : someSelected ? "indeterminate" : false}
                onCheckedChange={toggleAll}
                aria-label="Select all transactions"
              />
            </TableHead>
            <TableHead>
              <SortButton
                label="Date"
                active={sortKey === "occurred_at"}
                onClick={() => toggleSort("occurred_at")}
              />
            </TableHead>
            <TableHead>
              <SortButton
                label="Amount"
                active={sortKey === "amount"}
                onClick={() => toggleSort("amount")}
              />
            </TableHead>
            <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Payment name
            </TableHead>
            <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Account
            </TableHead>
            <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Method
            </TableHead>
            <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Category
            </TableHead>
            <TableHead>
              <SortButton
                label="Status"
                active={sortKey === "status"}
                onClick={() => toggleSort("status")}
              />
            </TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedRows.map((row, i) => {
            const color = colorForCategory(row.category);
            const isSelected = selected.has(row.id);
            const isExpense = row.amount < 0;
            const status = (row.status as TxStatus) in statusStyles ? (row.status as TxStatus) : "Successful";
            const currency = (row.assets?.currency as CurrencyCode) ?? DISPLAY_CURRENCY;
            const converted = convertedAmountLabel(Math.abs(row.amount), currency);

            return (
              <TableRow
                key={row.id}
                data-state={isSelected ? "selected" : undefined}
                className={cn(
                  "border-border/70 hover:bg-accent/40",
                  isSelected ? "bg-primary/5" : i % 2 === 1 ? "bg-accent/30" : undefined
                )}
              >
                <TableCell>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleRow(row.id)}
                    aria-label={`Select ${row.name}`}
                  />
                </TableCell>
                <TableCell className="text-foreground/70">
                  {formatTxDate(row.occurred_at)}
                </TableCell>
                <TableCell
                  className={cn("font-medium", isExpense ? "text-foreground" : "text-success")}
                >
                  {isExpense ? "- " : "+ "}
                  {formatCurrency(Math.abs(row.amount), currency)}
                  {converted && (
                    <span className="ml-1.5 font-normal text-muted-foreground">({converted})</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {row.name.charAt(0).toUpperCase()}
                    </span>
                    {row.name}
                    {row.transfer_group_id && (
                      <span title="Part of a transfer between your assets">
                        <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-primary" />
                      </span>
                    )}
                    {!row.include_in_budget && !row.transfer_group_id && (
                      <span title="Excluded from budget">
                        <CircleSlash className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-foreground/70">{row.assets?.name ?? "—"}</TableCell>
                <TableCell className="text-foreground/70">{row.method}</TableCell>
                <TableCell className="text-foreground/70">{row.category}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold",
                      statusStyles[status]
                    )}
                  >
                    {status}
                  </span>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label="Row actions"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 hover:bg-accent"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Eye className="h-4 w-4" />
                        View details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => removeRow(row)}
                      >
                        <Trash2 className="h-4 w-4" />
                        {row.transfer_group_id ? "Delete transfer" : "Delete"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
