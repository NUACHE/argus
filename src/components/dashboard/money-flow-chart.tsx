"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { DISPLAY_CURRENCY } from "@/lib/currency";
import type { MonthlyTrendPoint } from "@/lib/trends";

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; dataKey: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const income = payload.find((p) => p.dataKey === "income")?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === "expense")?.value ?? 0;

  return (
    <div className="rounded-xl bg-foreground px-4 py-2 text-sm text-background shadow-lg">
      <p className="font-semibold">{label}</p>
      <p>Income {DISPLAY_CURRENCY} {income.toLocaleString()}</p>
      <p>Expense {DISPLAY_CURRENCY} {expense.toLocaleString()}</p>
    </div>
  );
}

export function MoneyFlowChart({ data }: { data: MonthlyTrendPoint[] }) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <h2 className="text-lg font-bold">Money flow</h2>
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7469e8]" />
              Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#c1baf5]" />
              Expense
            </span>
          </div>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          Last {data.length} months · {DISPLAY_CURRENCY}
        </span>
      </div>

      <div className="mt-6 h-70 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={6} margin={{ top: 20, right: 0, left: -10, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#ecebf6" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8e8ba3", fontSize: 13 }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8e8ba3", fontSize: 13 }}
              tickFormatter={(v) => (v === 0 ? "0" : `${(v / 1000).toFixed(0)}k`)}
            />
            <Tooltip cursor={false} content={<CustomTooltip />} />
            <Bar dataKey="income" fill="#7469e8" radius={[6, 6, 6, 6]} maxBarSize={22} />
            <Bar dataKey="expense" fill="#c1baf5" radius={[6, 6, 6, 6]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
