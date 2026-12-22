"use client";

import * as React from "react";
import { Check, Flame, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScoreStrip } from "@/components/reflect/score-strip";
import { cn } from "@/lib/utils";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";
import { addDays, formatDateLong, fromDateKey, type DateKey } from "@/lib/dates";
import { saveCheckin } from "@/lib/reflect-actions";
import {
  checkinStreak,
  dailyHabits,
  scoreLabels,
  stressWarning,
  type Checkin,
} from "@/lib/reflect-data";

type ScoreKey = "mood" | "energy" | "stress";

function emptyCheckin(date: DateKey): Checkin {
  return { date, mood: null, energy: null, stress: null, slept_by_11: null, habits: {}, went_well: null, on_mind: null };
}

function ScoreRow({
  label,
  hint,
  value,
  labels,
  onChange,
}: {
  label: string;
  hint: string;
  value: number | null;
  labels: readonly string[];
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-muted-foreground">{value ? labels[value - 1] : hint}</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${label} ${n}: ${labels[n - 1]}`}
            onClick={() => onChange(n)}
            className={cn(
              "h-10 rounded-xl border text-sm font-semibold transition-colors",
              value === n
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:bg-accent"
            )}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CheckinPanel({
  today,
  checkins,
  onSaved,
}: {
  today: DateKey;
  checkins: Checkin[];
  onSaved: (checkin: Checkin) => void;
}) {
  const [date, setDate] = React.useState<DateKey>(today);
  const existing = checkins.find((c) => c.date === date) ?? null;
  const [draft, setDraft] = React.useState<Checkin>(existing ?? emptyCheckin(date));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [savedAt, setSavedAt] = React.useState<DateKey | null>(null);

  const pickDate = (next: DateKey) => {
    setDate(next);
    setDraft(checkins.find((c) => c.date === next) ?? emptyCheckin(next));
    setError(null);
    setSavedAt(null);
  };

  const setScore = (key: ScoreKey, value: number) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setSavedAt(null);
  };

  const isWeekday = [1, 2, 3, 4, 5].includes(fromDateKey(date).getDay());
  const habits = dailyHabits.filter((h) => !h.weekdaysOnly || isWeekday);
  const streak = checkinStreak(checkins, today);
  const warning = stressWarning(checkins, today);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.mood || !draft.energy || !draft.stress) {
      setError("Tap a number for mood, energy and stress.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await saveCheckin({
        ...draft,
        went_well: draft.went_well?.trim() || null,
        on_mind: draft.on_mind?.trim() || null,
      });
      onSaved(saved);
      setDraft(saved);
      setSavedAt(saved.date);
    } catch (err) {
      setError(describeUnexpectedError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_420px] xl:items-start">
      <Card className="rounded-3xl border-border/60 p-5 shadow-none sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{date === today ? "Today's check-in" : "Check-in"}</h2>
            <p className="text-sm text-muted-foreground">{formatDateLong(date)}</p>
          </div>
          <div className="flex gap-1 rounded-full bg-secondary p-1">
            {[
              [today, "Today"],
              [addDays(today, -1), "Yesterday"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => pickDate(value)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  date === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
                {checkins.some((c) => c.date === value) && <Check className="ml-1 inline h-3 w-3" />}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <ScoreRow label="Mood" hint="1 low · 5 great" value={draft.mood} labels={scoreLabels.mood} onChange={(v) => setScore("mood", v)} />
          <ScoreRow label="Energy" hint="1 drained · 5 full" value={draft.energy} labels={scoreLabels.energy} onChange={(v) => setScore("energy", v)} />
          <ScoreRow label="Stress" hint="1 calm · 5 very high" value={draft.stress} labels={scoreLabels.stress} onChange={(v) => setScore("stress", v)} />

          <div className="space-y-1.5">
            <Label>In bed by 11pm last night?</Label>
            <div className="flex gap-1.5">
              {[
                [true, "Yes"],
                [false, "No"],
              ].map(([value, label]) => (
                <button
                  key={String(value)}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, slept_by_11: value as boolean }))}
                  className={cn(
                    "h-9 flex-1 rounded-xl border text-sm font-medium transition-colors",
                    draft.slept_by_11 === value ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"
                  )}
                >
                  {label as string}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Today I…</Label>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {habits.map((h) => {
                const on = Boolean(draft.habits?.[h.key]);
                return (
                  <button
                    key={h.key}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setDraft((d) => ({ ...d, habits: { ...d.habits, [h.key]: !on } }))}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                      on ? "border-emerald-500/40 bg-emerald-500/5" : "border-border hover:bg-accent"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2",
                        on ? "border-emerald-500 bg-emerald-500 text-white" : "border-border"
                      )}
                    >
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    {h.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="went-well">What went well?</Label>
            <Input
              id="went-well"
              value={draft.went_well ?? ""}
              onChange={(e) => setDraft((d) => ({ ...d, went_well: e.target.value }))}
              placeholder="One line"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="on-mind">What&apos;s on your mind?</Label>
            <Textarea
              id="on-mind"
              rows={2}
              value={draft.on_mind ?? ""}
              onChange={(e) => setDraft((d) => ({ ...d, on_mind: e.target.value }))}
              placeholder="Get it out of your head before bed"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving} className="rounded-full px-6">
              {saving ? "Saving..." : existing ? "Update check-in" : "Save check-in"}
            </Button>
            {savedAt === date && (
              <span className="flex items-center gap-1 text-sm text-emerald-600">
                <Check className="h-4 w-4" /> Saved. Phone away now.
              </span>
            )}
          </div>
        </form>
      </Card>

      <div className="space-y-5">
        {warning !== null && (
          <Card className="rounded-3xl border-amber-500/40 bg-amber-500/5 p-5 shadow-none">
            <p className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
              <TriangleAlert className="h-4 w-4" />
              Stress has averaged {warning} for two weeks
            </p>
            <p className="mt-1.5 text-sm text-foreground/80">
              Lighten next week: skip a focus block or two and protect your rest. If it stays high, talk to
              someone you trust. That&apos;s part of the plan, not a failure of it.
            </p>
          </Card>
        )}

        <Card className="rounded-3xl border-border/60 p-5 shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Last 14 days</h3>
            <span className="flex items-center gap-1 text-sm font-semibold">
              <Flame className="h-4 w-4 text-orange-500" />
              {streak}-day streak
            </span>
          </div>
          <div className="mt-3">
            <ScoreStrip checkins={checkins} today={today} />
          </div>
        </Card>
      </div>
    </div>
  );
}
