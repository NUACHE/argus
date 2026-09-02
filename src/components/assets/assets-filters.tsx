import { ChevronDown, RotateCcw } from "lucide-react";

const filters = ["Category", "Balance"];

export function AssetsFilters({ itemCount }: { itemCount: number }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((label) => (
          <button
            key={label}
            type="button"
            className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground/80 hover:bg-accent"
          >
            {label}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        ))}

        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary hover:bg-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset all
        </button>
      </div>

      <p className="text-sm text-muted-foreground">
        {itemCount} {itemCount === 1 ? "item" : "items"}
      </p>
    </div>
  );
}
