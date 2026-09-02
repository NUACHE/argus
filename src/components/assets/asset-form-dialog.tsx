"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { currencyOptions, DISPLAY_CURRENCY, type CurrencyCode } from "@/lib/currency";
import { assetCategories, type Asset, type AssetCategory } from "@/lib/assets-data";

type AssetFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Asset;
  onSaved: (asset: Asset) => void;
};

export function AssetFormDialog({ open, onOpenChange, asset, onSaved }: AssetFormDialogProps) {
  const isEdit = Boolean(asset);
  const [category, setCategory] = React.useState<AssetCategory>(
    asset?.category ?? assetCategories[0]
  );
  const [currency, setCurrency] = React.useState<CurrencyCode>(asset?.currency ?? DISPLAY_CURRENCY);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-syncs the controlled selects to the target asset each time this dialog opens, not a derivable render value
      setCategory(asset?.category ?? assetCategories[0]);
      setCurrency(asset?.currency ?? DISPLAY_CURRENCY);
      setError(null);
    }
  }, [open, asset]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name"));
    const account = String(formData.get("account") || "");
    const balance = Number(formData.get("balance"));
    const changePercent = Number(formData.get("change_percent") || 0);

    setLoading(true);
    try {
      const supabase = createClient();

      if (isEdit && asset) {
        const { data, error: updateError } = await supabase
          .from("assets")
          .update({
            name,
            category,
            account: account || null,
            balance,
            currency,
            change_percent: changePercent,
          })
          .eq("id", asset.id)
          .select()
          .single();

        if (updateError || !data) {
          setError(updateError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as Asset);
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError("You need to be signed in to add an asset.");
          return;
        }

        const { data, error: insertError } = await supabase
          .from("assets")
          .insert({
            user_id: user.id,
            name,
            category,
            account: account || null,
            balance,
            currency,
            change_percent: changePercent,
          })
          .select()
          .single();

        if (insertError || !data) {
          setError(insertError?.message ?? "Something went wrong. Please try again.");
          return;
        }
        onSaved(data as Asset);
        form.reset();
      }

      onOpenChange(false);
    } catch (err) {
      console.error("Save asset failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit asset" : "Add asset"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the details for this asset." : "Track something new that you own."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              defaultValue={asset?.name}
              placeholder="e.g. Chase Checking"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as AssetCategory)}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assetCategories.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="account">Account / location</Label>
              <Input
                id="account"
                name="account"
                defaultValue={asset?.account ?? ""}
                placeholder="•••• 3254"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="balance">Balance</Label>
              <Input
                id="balance"
                name="balance"
                type="number"
                min="0"
                step="0.01"
                defaultValue={asset?.balance}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencyOptions.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="change_percent">Change vs last month (%)</Label>
            <Input
              id="change_percent"
              name="change_percent"
              type="number"
              step="0.1"
              defaultValue={asset?.change_percent ?? 0}
              placeholder="0"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading} className="rounded-full">
              {loading ? "Saving..." : isEdit ? "Save changes" : "Add asset"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
