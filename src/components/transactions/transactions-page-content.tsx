"use client";

import * as React from "react";
import { TransactionsToolbar } from "@/components/transactions/transactions-toolbar";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import type { Transaction } from "@/lib/transactions-data";
import type { Asset } from "@/lib/assets-data";

export function TransactionsPageContent({
  initialTransactions,
  assets,
}: {
  initialTransactions: Transaction[];
  assets: Asset[];
}) {
  const [rows, setRows] = React.useState<Transaction[]>(initialTransactions);

  // Picks up server-fetched changes after router.refresh() (e.g. once a
  // transfer's sibling leg is removed server-side after a delete).
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs local rows with the server after router.refresh() (e.g. deleting a transfer's sibling leg)
    setRows(initialTransactions);
  }, [initialTransactions]);

  return (
    <>
      <TransactionsToolbar
        assets={assets}
        onAddTransaction={(transaction) => setRows((prev) => [transaction, ...prev])}
        onTransferred={(transactions) => setRows((prev) => [...transactions, ...prev])}
      />
      <TransactionsTable
        rows={rows}
        onDeleteRow={(id) => setRows((prev) => prev.filter((r) => r.id !== id))}
      />
    </>
  );
}
