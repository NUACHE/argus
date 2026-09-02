"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssetFormDialog } from "@/components/assets/asset-form-dialog";
import type { Asset } from "@/lib/assets-data";

export function AddAssetDialog({ onAdded }: { onAdded: (asset: Asset) => void }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="h-11 rounded-full px-5 text-sm font-medium"
      >
        <Plus className="h-4 w-4" />
        Add new asset
      </Button>
      <AssetFormDialog open={open} onOpenChange={setOpen} onSaved={onAdded} />
    </>
  );
}
