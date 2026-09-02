"use client";

import { CalendarDays, SlidersHorizontal, FileUp } from "lucide-react";
import { AddTransactionDialog } from "@/components/transactions/add-transaction-dialog";
import { TransferDialog } from "@/components/transactions/transfer-dialog";
import type { Transaction } from "@/lib/transactions-data";
import type { Asset } from "@/lib/assets-data";

export function TransactionsToolbar({
  assets,
  onAddTransaction,
  onTransferred,
}: {
  assets: Asset[];
  onAddTransaction: (transaction: Transaction) => void;
  onTransferred: (transactions: Transaction[]) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Calendar"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <CalendarDays className="h-4.5 w-4.5 text-foreground/70" />
        </button>
        <button
          type="button"
          className="flex h-11 items-center rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          01 Jun - 01 Jul 2024
        </button>
        <button
          type="button"
          aria-label="Filters"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <SlidersHorizontal className="h-4.5 w-4.5 text-foreground/70" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          <FileUp className="h-4 w-4" />
          Export CSV
        </button>
        <TransferDialog assets={assets} onTransferred={onTransferred} />
        <AddTransactionDialog assets={assets} onAdded={onAddTransaction} />
      </div>
    </div>
  );
}
