import { cn } from "@/lib/utils";
import { addDays, fromDateKey, type DateKey } from "@/lib/dates";
import type { Checkin } from "@/lib/reflect-data";

// One-hue ordinal ramp (validated with the dataviz palette script): score 1 → 5
// reads light → dark on light surfaces, dark → light on dark ones.
const cellClasses = [
  "bg-[#84b9f3] text-[#0e3d7e] dark:bg-[#1757ac] dark:text-white",
  "bg-[#519ced] text-[#0e3d7e] dark:bg-[#2370cd] dark:text-white",
  "bg-[#257de0] text-white dark:bg-[#338ced] dark:text-white",
  "bg-[#1b64be] text-white dark:bg-[#6aabf1] dark:text-[#0e3d7e]",
  "bg-[#0f4a96] text-white dark:bg-[#9dc8f7] dark:text-[#0e3d7e]",
];

const rows = [
  { key: "mood", label: "Mood" },
  { key: "energy", label: "Energy" },
  { key: "stress", label: "Stress" },
] as const;

/** Last `days` days of mood / energy / stress as a 3-row strip, value printed in each cell. */
export function ScoreStrip({ checkins, today, days = 14 }: { checkins: Checkin[]; today: DateKey; days?: number }) {
  const dates = Array.from({ length: days }, (_, i) => addDays(today, i - days + 1));
  const byDate = new Map(checkins.map((c) => [c.date, c]));

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate" style={{ borderSpacing: 2 }}>
        <caption className="sr-only">Mood, energy and stress scores (1–5) for the last {days} days</caption>
        <thead>
          <tr>
            <th className="w-14" />
            {dates.map((date) => {
              const d = fromDateKey(date);
              return (
                <th key={date} scope="col" className="text-[10px] font-medium text-muted-foreground">
                  <span className="block">{d.toLocaleDateString("en-GB", { weekday: "narrow" })}</span>
                  <span className="block">{d.getDate()}</span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="pr-1 text-left text-xs font-medium text-muted-foreground">
                {row.label}
              </th>
              {dates.map((date) => {
                const value = byDate.get(date)?.[row.key] ?? null;
                const label = `${row.label} on ${fromDateKey(date).toLocaleDateString("en-GB", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}: ${value ?? "no check-in"}`;
                return (
                  <td key={date} className="p-0">
                    <div
                      title={label}
                      aria-label={label}
                      className={cn(
                        "flex h-7 min-w-6 items-center justify-center rounded-[4px] text-[11px] font-semibold tabular-nums",
                        value ? cellClasses[value - 1] : "border border-dashed border-border text-transparent"
                      )}
                    >
                      {value ?? "·"}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1.5 text-[11px] text-muted-foreground">Stronger colour = higher score (1–5). Dashed = no check-in.</p>
    </div>
  );
}
