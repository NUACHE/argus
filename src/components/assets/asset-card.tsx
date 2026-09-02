"use client";

import * as React from "react";
import { ArrowDownRight, ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AssetFormDialog } from "@/components/assets/asset-form-dialog";
import { cn } from "@/lib/utils";
import { convertedAmountLabel, formatCurrency } from "@/lib/currency";
import { createClient } from "@/lib/supabase/client";
import { categoryColors, categoryIcons, type Asset } from "@/lib/assets-data";

export function AssetCard({
  asset,
  onUpdated,
  onDeleted,
}: {
  asset: Asset;
  onUpdated: (asset: Asset) => void;
  onDeleted: (id: string) => void;
}) {
  const [editOpen, setEditOpen] = React.useState(false);
  const { id, name, category, account, balance, currency, change_percent } = asset;
  const color = categoryColors[category];
  const Icon = categoryIcons[category];
  const isPositive = change_percent > 0;
  const isFlat = change_percent === 0;
  const converted = convertedAmountLabel(balance, currency);

  const handleDelete = async () => {
    onDeleted(id);
    try {
      const supabase = createClient();
      await supabase.from("assets").delete().eq("id", id);
    } catch {
      // Supabase isn't configured — the card is already removed locally.
    }
  };

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: `${color}1f`, color }}
          >
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-bold">{name}</h3>
            {account && <p className="text-xs text-muted-foreground">{account}</p>}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${name} options`}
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

      <div className="mt-5 flex items-end justify-between">
        <p className="text-2xl font-bold tracking-tight">
          {formatCurrency(balance, currency)}
          {converted && (
            <span className="ml-1.5 text-sm font-normal text-muted-foreground">({converted})</span>
          )}
        </p>

        <span
          className={cn(
            "flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-semibold",
            isFlat
              ? "bg-secondary text-muted-foreground"
              : isPositive
                ? "bg-success-foreground text-success"
                : "bg-destructive/10 text-destructive"
          )}
        >
          {!isFlat &&
            (isPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            ))}
          {Math.abs(change_percent)}%
        </span>
      </div>

      <span
        className="mt-4 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
        style={{ backgroundColor: `${color}1f`, color }}
      >
        {category}
      </span>

      <AssetFormDialog open={editOpen} onOpenChange={setEditOpen} asset={asset} onSaved={onUpdated} />
    </Card>
  );
}
