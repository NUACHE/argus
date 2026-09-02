"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

type CircularProgressProps = {
  percent: number;
  size?: number;
  strokeWidth?: number;
  defaultContent: React.ReactNode;
  hoverContent: React.ReactNode; // shown while hovering the "remaining" segment
};

export function CircularProgress({
  percent,
  size = 96,
  strokeWidth = 8,
  defaultContent,
  hoverContent,
}: CircularProgressProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const outerRadius = size / 2;
  const innerRadius = outerRadius - strokeWidth;
  const spent = Math.min(100, Math.max(0, percent));
  const data = [
    { name: "Spent", value: spent },
    { name: "Remaining", value: 100 - spent },
  ];

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            startAngle={90}
            endAngle={-270}
            innerRadius={innerRadius}
            outerRadius={outerRadius}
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
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {hoveredIndex === 1 ? hoverContent : defaultContent}
      </div>
    </div>
  );
}
