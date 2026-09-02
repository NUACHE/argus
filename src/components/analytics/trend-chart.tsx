"use client";

import {
  Area,
  AreaChart,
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
    <div className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm shadow-lg">
      <p className="font-semibold">{label}</p>
      <p className="mt-1 text-[#7469e8]">
        Income {DISPLAY_CURRENCY} {income.toLocaleString()}
      </p>
      <p className="text-[#c1baf5]">
        Expense {DISPLAY_CURRENCY} {expense.toLocaleString()}
      </p>
    </div>
  );
}

export function TrendChart({ data }: { data: MonthlyTrendPoint[] }) {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Income vs expenses</h2>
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

      <div className="mt-6 h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7469e8" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#7469e8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c1baf5" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#c1baf5" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#ecebf6" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8e8ba3", fontSize: 12 }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#8e8ba3", fontSize: 12 }}
              tickFormatter={(v) => (v === 0 ? "0" : `${(v / 1000).toFixed(0)}k`)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="income"
              stroke="#7469e8"
              strokeWidth={2.5}
              fill="url(#incomeFill)"
            />
            <Area
              type="monotone"
              dataKey="expense"
              stroke="#c1baf5"
              strokeWidth={2.5}
              fill="url(#expenseFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
