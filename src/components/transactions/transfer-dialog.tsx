"use client";

import * as React from "react";
import { ArrowLeftRight } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { convert, convertedAmountLabel, formatCurrency, getRatesInfo } from "@/lib/currency";
import type { Transaction } from "@/lib/transactions-data";
import type { Asset } from "@/lib/assets-data";

export function TransferDialog({
  assets,
  onTransferred,
}: {
  assets: Asset[];
  onTransferred: (transactions: Transaction[]) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [fromAssetId, setFromAssetId] = React.useState(assets[0]?.id ?? "");
  const [toAssetId, setToAssetId] = React.useState(assets[1]?.id ?? "");
  const [amount, setAmount] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the asset pickers to the current asset list each time this dialog opens
      setFromAssetId(assets[0]?.id ?? "");
      setToAssetId(assets.find((a) => a.id !== assets[0]?.id)?.id ?? "");
      setAmount("");
      setError(null);
    }
  }, [open, assets]);

  const fromAsset = assets.find((a) => a.id === fromAssetId);
  const toAsset = assets.find((a) => a.id === toAssetId);
  const fromAmount = Number(amount) || 0;
  const toAmount =
    fromAsset && toAsset ? convert(fromAmount, fromAsset.currency, toAsset.currency) : 0;
  const crossCurrency = fromAsset && toAsset && fromAsset.currency !== toAsset.currency;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!fromAsset || !toAsset) {
      setError("Choose which assets to transfer between.");
      return;
    }
    if (fromAssetId === toAssetId) {
      setError("Choose two different assets.");
      return;
    }
    if (fromAmount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const note = String(formData.get("note") || "").trim();

    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You need to be signed in to make a transfer.");
        return;
      }

      const label = note || "Transfer";
      const occurredAt = new Date().toISOString();

      const { data, error: rpcError } = await supabase.rpc("transfer_between_assets", {
        p_user_id: user.id,
        p_from_asset_id: fromAssetId,
        p_to_asset_id: toAssetId,
        p_from_amount: fromAmount,
        p_to_amount: toAmount,
        p_from_name: `${label} to ${toAsset.name}`,
        p_to_name: `${label} from ${fromAsset.name}`,
        p_occurred_at: occurredAt,
      });

      if (rpcError || !data) {
        setError(rpcError?.message ?? "Something went wrong. Please try again.");
        return;
      }

      const rows = data as Transaction[];
      const withAssetInfo = rows.map((row) => ({
        ...row,
        assets:
          row.asset_id === fromAssetId
            ? { name: fromAsset.name, currency: fromAsset.currency }
            : { name: toAsset.name, currency: toAsset.currency },
      }));

      onTransferred(withAssetInfo);
      setOpen(false);
      form.reset();
      setAmount("");
    } catch (err) {
      console.error("Transfer failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium hover:bg-accent"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Transfer
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer between assets</DialogTitle>
          <DialogDescription>
            Move money between two of your own assets — not counted as spend in your budgets.
          </DialogDescription>
        </DialogHeader>

        {assets.length < 2 ? (
          <p className="rounded-2xl bg-secondary p-4 text-sm text-foreground/80">
            You need at least two assets to make a transfer between them.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>From</Label>
              <Select value={fromAssetId} onValueChange={setFromAssetId}>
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
              <Label>To</Label>
              <Select value={toAssetId} onValueChange={setToAssetId}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assets
                    .filter((asset) => asset.id !== fromAssetId)
                    .map((asset) => {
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
              <Label htmlFor="amount">
                Amount {fromAsset ? `(${fromAsset.currency})` : ""}
              </Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              {crossCurrency && fromAmount > 0 && (
                <p className="text-xs text-muted-foreground">
                  ≈ {formatCurrency(toAmount, toAsset!.currency)} will land in {toAsset!.name}{" "}
                  ({getRatesInfo().isLive ? "live exchange rate" : "fixed fallback rate"}).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note">Note (optional)</Label>
              <Input id="note" name="note" placeholder="e.g. Monthly investing" />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button type="submit" disabled={loading} className="rounded-full">
                {loading ? "Transferring..." : "Transfer"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
