import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { colorForCategory, iconForCategory } from "@/lib/categories";
import { convertedAmountLabel, formatCurrency, type CurrencyCode } from "@/lib/currency";
import { formatTxDate, type Transaction } from "@/lib/transactions-data";

export function RecentTransactions({ transactions }: { transactions: Transaction[] }) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Recent transactions</h2>
        <Link
          href="/transactions"
          className="flex h-9 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs font-medium hover:bg-accent"
        >
          See all
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No transactions yet.</p>
      ) : (
        <Table className="mt-4 min-w-140">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Date
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Amount
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Payment name
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Method
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Category
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((tx) => {
              const Icon = iconForCategory(tx.category);
              const color = colorForCategory(tx.category);
              const currency = (tx.assets?.currency ?? "GHS") as CurrencyCode;
              const converted = convertedAmountLabel(Math.abs(tx.amount), currency);
              return (
                <TableRow key={tx.id} className="border-border/70 hover:bg-transparent">
                  <TableCell className="py-4 text-foreground/70">
                    {formatTxDate(tx.occurred_at)}
                  </TableCell>
                  <TableCell
                    className={`py-4 font-medium ${tx.amount < 0 ? "text-foreground" : "text-success"}`}
                  >
                    {tx.amount < 0 ? "-" : "+"}
                    {formatCurrency(Math.abs(tx.amount), currency)}
                    {converted && (
                      <span className="ml-1.5 font-normal text-muted-foreground">({converted})</span>
                    )}
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: color }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      {tx.name}
                    </div>
                  </TableCell>
                  <TableCell className="py-4 text-foreground/70">{tx.method}</TableCell>
                  <TableCell className="py-4 text-foreground/70">{tx.category}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
