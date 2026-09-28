"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { colorForCategory } from "@/lib/categories";
import { formatCurrencyCompact, DISPLAY_CURRENCY } from "@/lib/currency";

export function BudgetDonut({
  spentByCategory,
  monthLabel = "this month",
}: {
  spentByCategory: Record<string, number>;
  monthLabel?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  const categories = Object.entries(spentByCategory)
    .map(([name, value]) => ({ name, value, color: colorForCategory(name) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const total = categories.reduce((sum, c) => sum + c.value, 0);
  const hovered = hoveredIndex !== null ? categories[hoveredIndex] : null;

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Spending in {monthLabel}</h2>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border">
          <ArrowUpRight className="h-4 w-4 text-foreground/60" />
        </span>
      </div>

      {categories.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No spending recorded yet in {monthLabel}.</p>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <ul className="w-full space-y-3 text-sm">
            {categories.map((cat) => (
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
                  data={categories}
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
                  {categories.map((cat, index) => (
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
              <div className="w-26 wrap-break-word">
                <p className="truncate text-xs text-muted-foreground">
                  {hovered ? hovered.name : "Total for month"}
                </p>
                <p className="text-xl font-bold">
                  {formatCurrencyCompact(hovered ? hovered.value : total, DISPLAY_CURRENCY)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
