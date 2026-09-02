"use client";

import * as React from "react";
import { Pencil, StickyNote } from "lucide-react";
import { DayNoteDialog } from "@/components/schedule/day-note-dialog";
import type { DayNote, DayOfWeek } from "@/lib/schedule-data";

export function DayNoteBanner({
  day,
  note,
  onSaved,
}: {
  day: DayOfWeek;
  note: string | null;
  onSaved: (note: DayNote | null) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      {note ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-left"
        >
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span className="flex-1 text-sm italic text-foreground/80">{note}</span>
          <Pencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <StickyNote className="h-3.5 w-3.5" />
          Add a note for this day
        </button>
      )}

      <DayNoteDialog
        open={open}
        onOpenChange={setOpen}
        day={day}
        currentNote={note ?? ""}
        onSaved={onSaved}
      />
    </>
  );
}
