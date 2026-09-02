export type TxStatus = "Successful" | "Pending" | "Failed";

export type Transaction = {
  id: string;
  occurred_at: string;
  amount: number; // signed: positive = income, negative = expense
  name: string;
  method: string;
  category: string;
  status: string;
  asset_id: string | null;
  include_in_budget: boolean;
  transfer_group_id: string | null;
  assets?: { name: string; currency: string } | null; // joined asset info, when fetched with a select embed
};

export const statusStyles: Record<TxStatus, string> = {
  Successful: "bg-success-foreground text-success",
  Pending: "bg-amber-100 text-amber-700",
  Failed: "bg-destructive/10 text-destructive",
};

export { categoryOptions, colorForCategory } from "@/lib/categories";

export function formatTxDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
