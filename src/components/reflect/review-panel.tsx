"use client";

import * as React from "react";
import { Check, ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { daysBetween, type DateKey } from "@/lib/dates";
import { indexLogs } from "@/lib/schedule-data";
import { loadReviewData, saveReview, type ReviewData } from "@/lib/reflect-actions";
import {
  areaAttention,
  checkinStats,
  dailyHabits,
  neglectedAreas,
  periodLabel,
  periodNames,
  periodRange,
  scheduleStats,
  shiftPeriod,
  type Review,
  type ReviewPeriod,
} from "@/lib/reflect-data";

const periods: ReviewPeriod[] = ["week", "month", "quarter", "year"];

// The plan's accountability questions, in order.
const questions: { key: keyof Review; label: string; hint: string; weekOnly?: boolean }[] = [
  { key: "accomplished", label: "What did I accomplish?", hint: "Wins, big and small" },
  { key: "missed", label: "What didn't I get done?", hint: "And why: time, energy, priorities?" },
  { key: "learned", label: "What did I learn?", hint: "About the work, or about myself" },
  { key: "neglected", label: "Which areas got too little attention?", hint: "" },
  { key: "change_next", label: "What will I change next time?", hint: "One or two concrete changes" },
  { key: "worries", label: "Worries → actions", hint: "List each worry, then an action, or let it go", weekOnly: true },
];

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-secondary/60 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function ReviewPanel({
  today,
  reviews,
  onSaved,
}: {
  today: DateKey;
  reviews: Review[];
  onSaved: (review: Review) => void;
}) {
  const [period, setPeriod] = React.useState<ReviewPeriod>("week");
  const [start, setStart] = React.useState<DateKey>(periodRange("week", today).start);
  const [data, setData] = React.useState<{ key: string; value: ReviewData } | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [justSaved, setJustSaved] = React.useState(false);

  const range = periodRange(period, start);
  const key = `${period}:${range.start}`;
  const existing = reviews.find((r) => r.period === period && r.period_start === range.start) ?? null;
  const [rating, setRating] = React.useState<number | null>(existing?.rating ?? null);

  React.useEffect(() => {
    let cancelled = false;
    loadReviewData(range.start, range.end)
      .then((value) => {
        if (!cancelled) setData({ key, value });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(describeUnexpectedError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [key, range.start, range.end]);

  const goTo = (nextPeriod: ReviewPeriod, nextStart: DateKey) => {
    setPeriod(nextPeriod);
    setStart(nextStart);
    const saved = reviews.find((r) => r.period === nextPeriod && r.period_start === nextStart);
    setRating(saved?.rating ?? null);
    setError(null);
    setLoadError(null);
    setJustSaved(false);
  };

  const loaded = data?.key === key ? data.value : null;
  const isFuture = range.start > today;
  const stats = loaded
    ? (() => {
        const logs = indexLogs(loaded.logs);
        const attention = areaAttention({
          goals: loaded.goals,
          contributions: loaded.contributions,
          milestones: loaded.milestones,
          areaPriorities: loaded.areaPriorities,
          from: range.start,
          to: range.end,
        });
        return {
          schedule: scheduleStats(loaded.items, logs, range.start, range.end, today),
          checkins: checkinStats(loaded.checkins, range.start, range.end),
          attention,
          neglected: neglectedAreas(attention),
        };
      })()
    : null;
  const elapsedDays = isFuture ? 0 : daysBetween(range.start, range.end < today ? range.end : today);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const text = (name: string) => String(formData.get(name) ?? "").trim() || null;
    setSaving(true);
    setError(null);
    try {
      const saved = await saveReview({
        period,
        period_start: range.start,
        rating,
        accomplished: text("accomplished"),
        missed: text("missed"),
        learned: text("learned"),
        neglected: text("neglected"),
        change_next: text("change_next"),
        worries: period === "week" ? text("worries") : null,
      });
      onSaved(saved);
      setJustSaved(true);
    } catch (err) {
      setError(describeUnexpectedError(err));
    } finally {
      setSaving(false);
    }
  };

  const pastOfKind = reviews
    .filter((r) => r.period === period)
    .sort((a, b) => b.period_start.localeCompare(a.period_start))
    .slice(0, 8);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
      <Card className="rounded-3xl border-border/60 p-5 shadow-none sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-full bg-secondary p-1">
            {periods.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => goTo(p, periodRange(p, today).start)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {periodNames[p]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => goTo(period, shiftPeriod(period, range.start, -1))}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next period"
              onClick={() => goTo(period, shiftPeriod(period, range.start, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h2 className="mt-4 text-lg font-bold">
          {periodNames[period]} review: {periodLabel(period, range.start)}
        </h2>
        {existing && <p className="text-sm text-emerald-600">Saved. Edit and save again any time.</p>}

        {/* The numbers, filled in */}
        {loadError ? (
          <p className="mt-4 text-sm text-destructive">{loadError}</p>
        ) : !stats ? (
          <div className="mt-4 h-24 animate-pulse rounded-2xl bg-secondary/60" />
        ) : isFuture ? (
          <p className="mt-4 text-sm text-muted-foreground">This period hasn&apos;t started yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Tile
                label="Schedule done"
                value={stats.schedule.rate === null ? "—" : `${Math.round(stats.schedule.rate * 100)}%`}
                sub={`${stats.schedule.done} done · ${stats.schedule.missed} missed`}
              />
              <Tile label="Check-ins" value={`${stats.checkins.days}/${elapsedDays}`} sub="days" />
              <Tile
                label="Mood · energy · stress"
                value={[stats.checkins.mood, stats.checkins.energy, stats.checkins.stress].map((v) => v ?? "—").join(" · ")}
                sub="averages, 1–5"
              />
              <Tile
                label="In bed by 11"
                value={stats.checkins.sleepAnswered ? `${stats.checkins.sleptBy11}/${stats.checkins.sleepAnswered}` : "—"}
                sub="nights"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Areas that moved</p>
                {stats.attention.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active goals in this period.</p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {stats.attention.map((a) => (
                      <li key={a.area} className="flex items-start gap-2">
                        {a.actions > 0 ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        )}
                        <span>
                          <span className="font-medium">{a.label}</span>
                          <span className="text-muted-foreground">
                            {a.actions > 0 ? `: ${a.goals.join(", ")}` : ": no progress logged"}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Time on completed blocks</p>
                  {stats.schedule.hoursByCategory.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nothing ticked off yet.</p>
                  ) : (
                    <ul className="space-y-0.5 text-sm">
                      {stats.schedule.hoursByCategory.slice(0, 6).map((c) => (
                        <li key={c.category} className="flex justify-between">
                          <span>{c.category}</span>
                          <span className="tabular-nums text-muted-foreground">{c.hours} h</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {stats.checkins.days > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Daily habits</p>
                    <ul className="space-y-0.5 text-sm">
                      {dailyHabits.map((h) => {
                        const r = stats.checkins.habitRates[h.key];
                        return (
                          <li key={h.key} className="flex justify-between">
                            <span>{h.label}</span>
                            <span className="tabular-nums text-muted-foreground">
                              {r.done}/{r.of}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* What you write */}
        <form key={key} onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-border/60 pt-5">
          <div className="space-y-1.5">
            <Label>How did it go overall?</Label>
            <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Overall rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  onClick={() => setRating(n)}
                  className={cn(
                    "h-9 rounded-xl border text-sm font-semibold transition-colors",
                    rating === n ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {questions
            .filter((q) => !q.weekOnly || period === "week")
            .map((q) => (
              <div key={q.key} className="space-y-1.5">
                <Label htmlFor={`review-${q.key}`}>{q.label}</Label>
                <Textarea
                  id={`review-${q.key}`}
                  name={q.key}
                  rows={q.key === "worries" ? 3 : 2}
                  defaultValue={(existing?.[q.key] as string | null) ?? ""}
                  placeholder={
                    q.key === "neglected"
                      ? stats?.neglected.length
                        ? `Suggested from your data: ${stats.neglected.join(", ")}`
                        : "Every active area moved. Anything that still felt neglected?"
                      : q.hint
                  }
                />
              </div>
            ))}

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving} className="rounded-full px-6">
              {saving ? "Saving..." : existing ? "Update review" : "Save review"}
            </Button>
            {justSaved && (
              <span className="flex items-center gap-1 text-sm text-emerald-600">
                <Check className="h-4 w-4" /> Saved
              </span>
            )}
          </div>
        </form>
      </Card>

      <Card className="rounded-3xl border-border/60 p-5 shadow-none">
        <h3 className="font-bold">Past {periodNames[period].toLowerCase()} reviews</h3>
        {pastOfKind.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">None yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {pastOfKind.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => goTo(period, r.period_start)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-accent",
                    r.period_start === range.start && "bg-accent"
                  )}
                >
                  <span>{periodLabel(period, r.period_start)}</span>
                  {r.rating && <span className="text-xs font-semibold text-muted-foreground">{r.rating}/5</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
