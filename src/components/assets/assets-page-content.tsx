"use client";

import * as React from "react";
import { StatCard } from "@/components/dashboard/stat-card";
import { AssetsToolbar } from "@/components/assets/assets-toolbar";
import { AssetsFilters } from "@/components/assets/assets-filters";
import { AssetCard } from "@/components/assets/asset-card";
import { AssetAllocationCard } from "@/components/assets/asset-allocation-card";
import { TopMoversCard } from "@/components/assets/top-movers-card";
import { AddAssetDialog } from "@/components/assets/add-asset-dialog";
import { computeAssetSummary, type Asset } from "@/lib/assets-data";
import { DISPLAY_CURRENCY } from "@/lib/currency";

export function AssetsPageContent({
  initialAssets,
  ratesInfo,
}: {
  initialAssets: Asset[];
  ratesInfo: { isLive: boolean; lastUpdatedIso: string | null };
}) {
  const [assets, setAssets] = React.useState<Asset[]>(initialAssets);

  const addAsset = (asset: Asset) => setAssets((prev) => [asset, ...prev]);
  const updateAsset = (asset: Asset) =>
    setAssets((prev) => prev.map((a) => (a.id === asset.id ? asset : a)));
  const removeAsset = (id: string) => setAssets((prev) => prev.filter((a) => a.id !== id));

  if (assets.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-dashed border-border p-12 text-center">
        <p className="font-medium">No assets yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Add your first asset to see your net worth take shape.
        </p>
        <div className="mt-5">
          <AddAssetDialog onAdded={addAsset} />
        </div>
      </div>
    );
  }

  return (
    <>
      <AssetsToolbar onAddAsset={addAsset} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {computeAssetSummary(assets).map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">
        Totals marked with ~ are estimated in {DISPLAY_CURRENCY} using{" "}
        {ratesInfo.isLive
          ? `exchange rates updated ${new Date(ratesInfo.lastUpdatedIso!).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}`
          : "fixed fallback exchange rates (live rates unavailable right now)"}
        .
      </p>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="space-y-5">
          <AssetsFilters itemCount={assets.length} />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {assets.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                onUpdated={updateAsset}
                onDeleted={removeAsset}
              />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <AssetAllocationCard assets={assets} />
          <TopMoversCard assets={assets} />
        </div>
      </div>
    </>
  );
}
