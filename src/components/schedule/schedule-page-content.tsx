"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { DayTabBar } from "@/components/schedule/day-tab-bar";
import { DayNoteBanner } from "@/components/schedule/day-note-banner";
import { ScheduleItemRow } from "@/components/schedule/schedule-item-row";
import { AddScheduleItemDialog } from "@/components/schedule/add-schedule-item-dialog";
import {
  dayLabels,
  groupByDay,
  todayKey,
  type DayNote,
  type DayOfWeek,
  type ScheduleItem,
} from "@/lib/schedule-data";

export function SchedulePageContent({
  initialItems,
  initialNotes,
}: {
  initialItems: ScheduleItem[];
  initialNotes: DayNote[];
}) {
  const [selectedDay, setSelectedDay] = React.useState<DayOfWeek>(todayKey());
  const [items, setItems] = React.useState(initialItems);
  const [notes, setNotes] = React.useState(initialNotes);

  const addItem = (item: ScheduleItem) => setItems((prev) => [...prev, item]);
  const updateItem = (item: ScheduleItem) =>
    setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
  const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  const saveNote = (day: DayOfWeek, note: DayNote | null) =>
    setNotes((prev) => {
      const rest = prev.filter((n) => n.day_of_week !== day);
      return note ? [...rest, note] : rest;
    });

  const grouped = groupByDay(items);
  const dayItems = grouped[selectedDay];
  const dayNote = notes.find((n) => n.day_of_week === selectedDay)?.note ?? null;

  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <DayTabBar selectedDay={selectedDay} onSelect={setSelectedDay} />

      <div className="mt-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{dayLabels[selectedDay]}</h2>
          <p className="text-sm text-muted-foreground">
            {dayItems.length} {dayItems.length === 1 ? "block" : "blocks"}
          </p>
        </div>
        <AddScheduleItemDialog day={selectedDay} onAdded={addItem} />
      </div>

      <div className="mt-4">
        <DayNoteBanner
          day={selectedDay}
          note={dayNote}
          onSaved={(note) => saveNote(selectedDay, note)}
        />
      </div>

      <div className="mt-4 space-y-2">
        {dayItems.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No blocks for {dayLabels[selectedDay]} yet.
          </p>
        ) : (
          dayItems.map((item) => (
            <ScheduleItemRow
              key={item.id}
              item={item}
              onUpdated={updateItem}
              onDeleted={removeItem}
            />
          ))
        )}
      </div>
    </Card>
  );
}
