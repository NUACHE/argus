"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, Flag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useToday } from "@/lib/use-today";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { addDays, daysBetween, fromDateKey, startOfWeek, toDateKey, type DateKey } from "@/lib/dates";
import { indexLogs, colorForScheduleCategory } from "@/lib/schedule-data";
import { loadReviewData, type ReviewData } from "@/lib/reflect-actions";
import { checkinStats, periodRange, scheduleStats, type ReviewPeriod } from "@/lib/reflect-data";
import {
  asLifeGoal,
  goalPriorityRank,
  lifeAreaByKey,
  paceStatus,
  sortAreas,
  withMilestoneProgress,
} from "@/lib/life-goals";
import { habitStats, upcoming, weeklyCompletion } from "@/lib/progress-data";

const periodOptions: { value: ReviewPeriod; label: string }[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
  { value: "year", label: "This year" },
];

const WEEKS = 12;

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="rounded-3xl border-border/60 p-4 shadow-none">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}

function formatDay(key: DateKey) {
  return fromDateKey(key).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function ProgressPageContent() {
  const today = useToday();
  const [period, setPeriod] = React.useState<ReviewPeriod>("week");
  const [data, setData] = React.useState<ReviewData | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // One load covers the year so far (or the last 12 weeks, if longer) plus
  // the next month for "coming up"; switching period re-uses it.
  React.useEffect(() => {
    if (!today) return;
    let cancelled = false;
    const yearStart = `${today.slice(0, 4)}-01-01`;
    const trendStart = addDays(startOfWeek(today), -7 * (WEEKS - 1));
    loadReviewData(trendStart < yearStart ? trendStart : yearStart, addDays(today, 30))
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(describeUnexpectedError(err)));
    return () => {
      cancelled = true;
    };
  }, [today]);

  if (!today || (!data && !error)) {
    return <Card className="h-96 animate-pulse rounded-3xl border-border/60 shadow-none" />;
  }
  if (error || !data) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  const range = periodRange(period, today);
  const to = range.end < today ? range.end : today;
  const logs = indexLogs(data.logs);
  const sched = scheduleStats(data.items, logs, range.start, range.end, today);
  const checks = checkinStats(data.checkins, range.start, range.end);
  const elapsed = daysBetween(range.start, to);
  const trend = weeklyCompletion(data.items, logs, today, WEEKS);
  const habits = habitStats(data.items, logs, range.start, range.end, today);
  const soon = upcoming(data.items, data.milestones, today);
  const goalName = new Map(data.goals.map((g) => [g.id, g.name]));

  const areaOrder = new Map(sortAreas(data.areaPriorities).map(({ area }, i) => [area.key, i]));
  const goals = data.goals
    .map((g) => withMilestoneProgress(asLifeGoal(g), data.milestones))
    .filter((g) => g.status === "active" && g.start_date <= range.end && g.target_date >= range.start)
    .map((g) => ({ goal: g, pace: paceStatus(g, today, data.milestones) }))
    .sort(
      (a, b) =>
        (areaOrder.get(a.goal.area) ?? 99) - (areaOrder.get(b.goal.area) ?? 99) ||
        goalPriorityRank[a.goal.priority] - goalPriorityRank[b.goal.priority]
    );
  const tracked = goals.filter((g) => g.pace.kind !== "not-started");
  const onTrack = tracked.filter((g) => g.pace.kind === "on-track" || g.pace.kind === "done").length;
  const milestonesDone = data.milestones.filter((m) => {
    if (!m.done_at) return false;
    const day = toDateKey(new Date(m.done_at));
    return day >= range.start && day <= to;
  });
  const maxHours = Math.max(1, ...sched.hoursByCategory.map((c) => c.hours));

  return (
    <>
      <div className="flex flex-wrap gap-1 self-start rounded-full bg-secondary p-1">
        {periodOptions.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => setPeriod(o.value)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              period === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Schedule done"
          value={sched.rate === null ? "—" : `${Math.round(sched.rate * 100)}%`}
          sub={`${sched.done} done · ${sched.missed} missed`}
        />
        <Tile label="Goals on track" value={tracked.length ? `${onTrack}/${tracked.length}` : "—"} sub="active goals" />
        <Tile label="Check-ins" value={`${checks.days}/${elapsed}`} sub="days" />
        <Tile
          label="Average stress"
          value={checks.stress === null ? "—" : String(checks.stress)}
          sub={checks.mood === null ? "1–5" : `mood ${checks.mood} · energy ${checks.energy}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="space-y-5">
          {/* Consistency: weekly completion, last 12 weeks */}
          <Card className="rounded-3xl border-border/60 p-5 shadow-none">
            <div className="flex items-baseline justify-between">
              <h2 className="font-bold">Consistency</h2>
              <p className="text-xs text-muted-foreground">Share of scheduled blocks done, per week</p>
            </div>
            <div className="mt-4 flex h-36 items-end gap-0.5" role="img" aria-label="Weekly completion, last 12 weeks">
              {trend.map((w) => {
                const pct = w.rate === null ? 0 : Math.round(w.rate * 100);
                const label = `Week of ${formatDay(w.weekStart)}: ${w.rate === null ? "nothing scheduled" : `${pct}% (${w.done}/${w.counted})`}`;
                const current = w.weekStart === startOfWeek(today);
                return (
                  <div key={w.weekStart} className="group relative flex h-full flex-1 flex-col justify-end" title={label}>
                    {w.rate !== null && (
                      <span className="mb-1 text-center text-[10px] tabular-nums text-muted-foreground opacity-0 group-hover:opacity-100">
                        {pct}%
                      </span>
                    )}
                    <div
                      className={cn(
                        "mx-auto w-full max-w-7 rounded-t-[4px] bg-[#257de0] dark:bg-[#338ced]",
                        !current && "opacity-80"
                      )}
                      style={{ height: w.rate === null ? 0 : `${Math.max(2, pct)}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex gap-0.5 border-t border-border/60 pt-1">
              {trend.map((w, i) => (
                <span key={w.weekStart} className="flex-1 text-center text-[10px] text-muted-foreground">
                  {i % 2 === trend.length % 2 || i === trend.length - 1
                    ? fromDateKey(w.weekStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
                    : ""}
                </span>
              ))}
            </div>
            <ul className="sr-only">
              {trend.map((w) => (
                <li key={w.weekStart}>
                  Week of {w.weekStart}: {w.rate === null ? "nothing scheduled" : `${Math.round(w.rate * 100)}%`}
                </li>
              ))}
            </ul>
          </Card>

          {/* Habits */}
          <Card className="rounded-3xl border-border/60 p-5 shadow-none">
            <h2 className="font-bold">Habits</h2>
            <p className="text-xs text-muted-foreground">Training and goal-linked blocks, done vs scheduled</p>
            {habits.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No habits scheduled in this period yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {habits.map((h) => {
                  const pct = h.scheduled ? Math.round((h.done / h.scheduled) * 100) : 0;
                  return (
                    <li key={h.title}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorForScheduleCategory(h.category) }} />
                          <span className="truncate font-medium">{h.title}</span>
                          {h.goalId && goalName.get(h.goalId) && (
                            <span className="hidden truncate text-xs text-muted-foreground sm:inline">→ {goalName.get(h.goalId)}</span>
                          )}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {h.done}/{h.scheduled} · {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-[#cce3fd] dark:bg-[#1f2a44]">
                        <div className="h-full rounded-full bg-[#257de0] dark:bg-[#338ced]" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Time by category */}
          <Card className="rounded-3xl border-border/60 p-5 shadow-none">
            <h2 className="font-bold">Where your time went</h2>
            <p className="text-xs text-muted-foreground">Hours on completed blocks</p>
            {sched.hoursByCategory.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Tick blocks off on the schedule and this fills in.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {sched.hoursByCategory.map((c) => (
                  <li key={c.category} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorForScheduleCategory(c.category) }} />
                      {c.category}
                    </span>
                    <div className="h-2 rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-foreground/35" style={{ width: `${(c.hours / maxHours) * 100}%` }} />
                    </div>
                    <span className="text-right tabular-nums text-muted-foreground">{c.hours} h</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {/* Goals */}
          <Card className="rounded-3xl border-border/60 p-5 shadow-none">
            <div className="flex items-baseline justify-between">
              <h2 className="font-bold">Goals</h2>
              <Link href="/goals" className="text-xs font-medium text-muted-foreground hover:text-foreground">
                All goals
              </Link>
            </div>
            {goals.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No active goals in this period.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {goals.slice(0, 12).map(({ goal, pace }) => {
                  const pct = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
                  const tone =
                    pace.kind === "behind" || pace.kind === "ended"
                      ? "text-amber-700 dark:text-amber-400"
                      : pace.kind === "on-track" || pace.kind === "done"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground";
                  const text =
                    pace.kind === "behind"
                      ? goal.kind === "milestones"
                        ? `${pace.by} overdue`
                        : "Behind"
                      : pace.kind === "on-track"
                        ? "On track"
                        : pace.kind === "done"
                          ? "Done"
                          : pace.kind === "not-started"
                            ? "Not started"
                            : pace.kind === "ended"
                              ? "Ended short"
                              : "";
                  return (
                    <li key={goal.id}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: lifeAreaByKey[goal.area].color }} />
                          <span className="truncate font-medium">{goal.name}</span>
                        </span>
                        <span className={cn("shrink-0 text-xs font-semibold", tone)}>{text}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-foreground/35" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Coming up */}
          <Card className="rounded-3xl border-border/60 p-5 shadow-none">
            <h2 className="font-bold">Coming up</h2>
            {soon.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Nothing one-off in the next week, no milestones due this month.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {soon.slice(0, 10).map((u, i) => (
                  <li key={`${u.kind}-${u.date}-${i}`} className="flex items-start gap-2 text-sm">
                    {u.kind === "block" ? (
                      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <Flag className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="min-w-0">
                      <span className="font-medium">{u.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatDay(u.date)}
                        {u.kind === "block" ? ` · ${u.time}` : ` · ${goalName.get(u.goalId) ?? "milestone"}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Highlights */}
          <Card className="rounded-3xl border-border/60 p-5 shadow-none">
            <h2 className="font-bold">Highlights</h2>
            {milestonesDone.length === 0 && sched.done === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Your wins for this period will show here.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {sched.done > 0 && (
                  <li>
                    <span className="font-semibold">{sched.done}</span> blocks completed
                  </li>
                )}
                {milestonesDone.map((m) => (
                  <li key={m.id} className="flex items-start gap-2">
                    <Flag className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      {m.title}
                      <span className="block text-xs text-muted-foreground">{goalName.get(m.goal_id)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
