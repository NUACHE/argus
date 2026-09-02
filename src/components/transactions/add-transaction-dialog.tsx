"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { convertedAmountLabel, formatCurrency } from "@/lib/currency";
import { categoryOptions, type Transaction } from "@/lib/transactions-data";
import type { Asset } from "@/lib/assets-data";

type TxType = "expense" | "income";

export function AddTransactionDialog({
  assets,
  onAdded,
}: {
  assets: Asset[];
  onAdded: (transaction: Transaction) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<TxType>("expense");
  const [category, setCategory] = React.useState(categoryOptions[0]);
  const [assetId, setAssetId] = React.useState(assets[0]?.id ?? "");
  const [includeInBudget, setIncludeInBudget] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the asset picker to the current asset list each time this dialog opens
      setAssetId(assets[0]?.id ?? "");
    }
  }, [open, assets]);

  const selectedAsset = assets.find((a) => a.id === assetId);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!assetId) {
      setError("Choose which asset this transaction affects.");
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name"));
    const method = String(formData.get("method") || "—");
    const rawAmount = Number(formData.get("amount"));
    const amount = type === "expense" ? -Math.abs(rawAmount) : Math.abs(rawAmount);

    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You need to be signed in to add a transaction.");
        return;
      }

      const { data, error: rpcError } = await supabase.rpc(
        "add_transaction_and_adjust_asset",
        {
          p_user_id: user.id,
          p_asset_id: assetId,
          p_name: name,
          p_method: method,
          p_category: category,
          p_amount: amount,
          p_occurred_at: new Date().toISOString(),
          p_include_in_budget: includeInBudget,
        }
      );

      if (rpcError || !data) {
        setError(rpcError?.message ?? "Something went wrong. Please try again.");
        return;
      }

      onAdded({
        ...data,
        assets: selectedAsset
          ? { name: selectedAsset.name, currency: selectedAsset.currency }
          : null,
      });
      setOpen(false);
      form.reset();
      setType("expense");
      setCategory(categoryOptions[0]);
      setIncludeInBudget(true);
    } catch (err) {
      console.error("Add transaction failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-11 rounded-full px-5 text-sm font-medium">
          <Plus className="h-4 w-4" />
          Add new
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add transaction</DialogTitle>
          <DialogDescription>Record a new income or expense.</DialogDescription>
        </DialogHeader>

        {assets.length === 0 ? (
          <p className="rounded-2xl bg-secondary p-4 text-sm text-foreground/80">
            You need at least one asset before adding transactions.{" "}
            <Link href="/assets" className="font-medium text-primary hover:underline">
              Add one from the Assets page
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
              <button
                type="button"
                onClick={() => setType("expense")}
                className={cn(
                  "h-8 flex-1 rounded-full text-sm font-medium transition-colors",
                  type === "expense"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                )}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setType("income")}
                className={cn(
                  "h-8 flex-1 rounded-full text-sm font-medium transition-colors",
                  type === "income"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                )}
              >
                Income
              </button>
            </div>

            <div className="space-y-1.5">
              <Label>{type === "expense" ? "Paying from" : "Depositing into"}</Label>
              <Select value={assetId} onValueChange={setAssetId}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assets.map((asset) => {
                    const converted = convertedAmountLabel(asset.balance, asset.currency);
                    return (
                      <SelectItem key={asset.id} value={asset.id}>
                        {asset.name} · {formatCurrency(asset.balance, asset.currency)}
                        {converted ? ` (${converted})` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" placeholder="e.g. Whole Foods" required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="amount">
                  Amount {selectedAsset ? `(${selectedAsset.currency})` : ""}
                </Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="method">Method</Label>
                <Input id="method" name="method" placeholder="VISA **1234" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {type === "expense" && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-secondary p-3">
                <Checkbox
                  id="include_in_budget"
                  checked={includeInBudget}
                  onCheckedChange={(checked) => setIncludeInBudget(checked === true)}
                  className="mt-0.5"
                />
                <Label htmlFor="include_in_budget" className="text-sm font-normal text-foreground/80">
                  Count toward this month&apos;s budget. Uncheck for one-off lump sums (like an
                  annual rent payment) so they don&apos;t spike a monthly category.
                </Label>
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button type="submit" disabled={loading} className="rounded-full">
                {loading ? "Adding..." : "Add transaction"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
