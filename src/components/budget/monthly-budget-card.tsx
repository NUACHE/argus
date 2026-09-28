"use client";

import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/budget/status-badge";
import { formatCurrencyParts, DISPLAY_CURRENCY } from "@/lib/currency";
import type { computeMonthlyTotals } from "@/lib/budget-data";

export function MonthlyBudgetCard({
  totals,
  monthLabel,
}: {
  totals: ReturnType<typeof computeMonthlyTotals>;
  monthLabel?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  const total = formatCurrencyParts(totals.total, DISPLAY_CURRENCY);
  const spent = formatCurrencyParts(totals.spent, DISPLAY_CURRENCY);
  const left = formatCurrencyParts(totals.left, DISPLAY_CURRENCY);
  const spentPercent = Math.min(100, totals.spentPercent);

  const data = [
    { name: "Spent", value: spentPercent },
    { name: "Remaining", value: 100 - spentPercent },
  ];

  const showLeft = hoveredIndex === 1;

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">
          {monthLabel ? `${monthLabel} budget` : "Monthly budget"}
        </h2>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border">
          <MoreHorizontal className="h-4 w-4 text-foreground/60" />
        </span>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight">
        {total.whole}
        <span className="text-muted-foreground">{total.cents}</span>
      </p>
      <div className="mt-2">
        <StatusBadge status={totals.status} />
      </div>

      <div className="relative mt-4 h-32.5 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius={90}
              outerRadius={120}
              paddingAngle={2}
              cornerRadius={8}
              stroke="none"
              isAnimationActive={false}
              onMouseEnter={(_, index) => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <Cell fill="#7469e8" opacity={hoveredIndex === null || hoveredIndex === 0 ? 1 : 0.35} />
              <Cell fill="#ece8fb" opacity={hoveredIndex === null || hoveredIndex === 1 ? 1 : 0.35} />
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-32 text-center">
          <p className="truncate text-sm text-muted-foreground">
            {showLeft ? "Left" : `${spentPercent}% spent`}
          </p>
          <p
            className="truncate text-2xl font-bold tracking-tight"
            title={showLeft ? `${left.whole}${left.cents}` : `${spent.whole}${spent.cents}`}
          >
            {showLeft ? left.whole : spent.whole}
            <span className="text-muted-foreground">{showLeft ? left.cents : spent.cents}</span>
          </p>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-6 border-t border-border/60 pt-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#7469e8]" />
          <span className="text-muted-foreground">Spent</span>
          <span className="font-semibold">
            {spent.whole}
            {spent.cents}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ece8fb]" />
          <span className="text-muted-foreground">Left</span>
          <span className="font-semibold">
            {left.whole}
            {left.cents}
          </span>
        </div>
      </div>
    </Card>
  );
}
