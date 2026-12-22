"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { CheckinPanel } from "@/components/reflect/checkin-panel";
import { ReviewPanel } from "@/components/reflect/review-panel";
import { cn } from "@/lib/utils";
import { useToday } from "@/lib/use-today";
import type { Checkin, Review } from "@/lib/reflect-data";

type Tab = "checkin" | "review";

export function ReflectPageContent({
  initialCheckins,
  initialReviews,
  initialTab,
}: {
  initialCheckins: Checkin[];
  initialReviews: Review[];
  initialTab: Tab;
}) {
  const today = useToday();
  const [tab, setTab] = React.useState<Tab>(initialTab);
  const [checkins, setCheckins] = React.useState(initialCheckins);
  const [reviews, setReviews] = React.useState(initialReviews);

  if (!today) return <Card className="h-96 animate-pulse rounded-3xl border-border/60 shadow-none" />;

  return (
    <>
      <div className="flex w-full max-w-xs gap-1 rounded-full bg-secondary p-1">
        {(
          [
            ["checkin", "Daily check-in"],
            ["review", "Reviews"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              "flex-1 rounded-full py-2 text-sm font-medium transition-colors",
              tab === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "checkin" ? (
        <CheckinPanel
          today={today}
          checkins={checkins}
          onSaved={(c) => setCheckins((prev) => [...prev.filter((x) => x.date !== c.date), c])}
        />
      ) : (
        <ReviewPanel
          today={today}
          reviews={reviews}
          onSaved={(r) =>
            setReviews((prev) => [r, ...prev.filter((x) => !(x.period === r.period && x.period_start === r.period_start))])
          }
        />
      )}
    </>
  );
}
