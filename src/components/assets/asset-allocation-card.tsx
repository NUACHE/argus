"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatCurrencyCompact, DISPLAY_CURRENCY } from "@/lib/currency";
import { computeAssetAllocation, computeTotalAssets, type Asset } from "@/lib/assets-data";

export function AssetAllocationCard({ assets }: { assets: Asset[] }) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const allocation = computeAssetAllocation(assets);
  const totalValue = computeTotalAssets(assets);
  const total = formatCurrencyCompact(totalValue, DISPLAY_CURRENCY);
  const totalFull = formatCurrency(totalValue, DISPLAY_CURRENCY);

  const hovered = hoveredIndex !== null ? allocation[hoveredIndex] : null;
  const centerLabel = hovered ? hovered.name : "Est. total";
  const centerValue = hovered
    ? formatCurrencyCompact(hovered.value, DISPLAY_CURRENCY)
    : `~${total}`;
  const centerTitle = hovered
    ? formatCurrency(hovered.value, DISPLAY_CURRENCY)
    : `~${totalFull}`;

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Allocation</h2>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border">
          <ArrowUpRight className="h-4 w-4 text-foreground/60" />
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <ul className="w-full space-y-3 text-sm">
          {allocation.map((cat) => (
            <li key={cat.name} className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-foreground/80">{cat.name}</span>
            </li>
          ))}
        </ul>

        <div className="relative flex h-47.5 w-47.5 shrink-0 items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={allocation}
                dataKey="value"
                nameKey="name"
                innerRadius="70%"
                outerRadius="100%"
                paddingAngle={4}
                cornerRadius={8}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                onMouseEnter={(_, index) => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {allocation.map((cat, index) => (
                  <Cell
                    key={cat.name}
                    fill={cat.color}
                    opacity={hoveredIndex === null || hoveredIndex === index ? 1 : 0.35}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="w-26 wrap-break-word" title={centerTitle}>
              <p className="truncate text-[11px] text-muted-foreground">{centerLabel}</p>
              <p className="text-base font-bold leading-tight">{centerValue}</p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
