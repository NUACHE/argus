// How demanding a day is, and where there's room. Pure functions, used by the
// schedule's load indicator, the overlap warning in the block form and the
// "suggest a free slot" button when rescheduling.

import { addDays, type DateKey } from "@/lib/dates";
import { itemsOn, logKey, type ScheduleItem, type ScheduleLog } from "@/lib/schedule-data";

/** Categories that take effort (vs meals, rest, routines). */
const EFFORT_CATEGORIES = new Set(["Work", "Project", "Study", "Fitness", "Creative", "Campus"]);

// Thresholds. A full workday plus training and one evening session is
// already ~11 h, so that's "heavy"; beyond 12.5 h, or no gap at all, is too much.
const HEAVY_EFFORT_HOURS = 11;
const OVERLOADED_EFFORT_HOURS = 12.5;
const MIN_FREE_HOURS = 0.75;
const LIGHT_EFFORT_HOURS = 4;

export type LoadLevel = "light" | "balanced" | "heavy" | "overloaded";

export const loadLabels: Record<LoadLevel, string> = {
  light: "Light day",
  balanced: "Balanced day",
  heavy: "Heavy day",
  overloaded: "Overloaded",
};

export function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function formatHours(hours: number) {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded} h`;
}

function timeOf(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

type Span = { start: number; end: number; item: ScheduleItem };

export function overlapping(spans: Span[]) {
  const pairs: [ScheduleItem, ScheduleItem][] = [];
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length && sorted[j].start < sorted[i].end; j++) {
      pairs.push([sorted[i].item, sorted[j].item]);
    }
  }
  return pairs;
}

/** Blocks that actually happen on a date (skipped / moved-away ones don't). */
export function activeItemsOn(items: ScheduleItem[], logs: Map<string, ScheduleLog>, date: DateKey) {
  return itemsOn(items, date).filter((item) => {
    const status = logs.get(logKey(item.id, date))?.status;
    return status !== "skipped" && status !== "rescheduled";
  });
}

export type DayLoad = {
  level: LoadLevel;
  effortHours: number;
  flexibleHours: number;
  freeHours: number;
  overlaps: [ScheduleItem, ScheduleItem][];
  reasons: string[];
  /** Flexible blocks that could be moved to lighten the day. */
  movable: ScheduleItem[];
};

export function dayLoad(dayItems: ScheduleItem[]): DayLoad {
  const spans = dayItems.map((item) => ({ start: minutesOf(item.start_time), end: minutesOf(item.end_time), item }));
  const overlaps = overlapping(spans);

  let effort = 0;
  let flexible = 0;
  for (const s of spans) {
    const hours = (s.end - s.start) / 60;
    if (EFFORT_CATEGORIES.has(s.item.category)) effort += hours;
    if (s.item.is_flexible) flexible += hours;
  }

  // Free = gaps between the first and last block of the day.
  let free = 0;
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  let cursor = sorted[0]?.start ?? 0;
  for (const s of sorted) {
    if (s.start > cursor) free += (s.start - cursor) / 60;
    cursor = Math.max(cursor, s.end);
  }

  const reasons: string[] = [];
  for (const [a, b] of overlaps) reasons.push(`“${a.title}” and “${b.title}” overlap`);
  if (effort > HEAVY_EFFORT_HOURS) reasons.push(`${formatHours(effort)} of work, training and study`);
  if (spans.length > 0 && free < MIN_FREE_HOURS) reasons.push(`only ${formatHours(free)} unscheduled`);

  let level: LoadLevel;
  if (overlaps.length > 0 || effort > OVERLOADED_EFFORT_HOURS || (effort > HEAVY_EFFORT_HOURS && free < 0.25)) {
    level = "overloaded";
  } else if (effort > HEAVY_EFFORT_HOURS || (spans.length > 0 && free < MIN_FREE_HOURS)) {
    level = "heavy";
  } else if (effort < LIGHT_EFFORT_HOURS) {
    level = "light";
  } else {
    level = "balanced";
  }

  return {
    level,
    effortHours: effort,
    flexibleHours: flexible,
    freeHours: free,
    overlaps,
    reasons,
    movable: dayItems.filter((i) => i.is_flexible),
  };
}

/** Existing blocks on that day that a new/edited block would clash with. */
export function clashesWith(
  items: ScheduleItem[],
  candidate: { id?: string; date: DateKey; start_time: string; end_time: string }
) {
  const start = minutesOf(candidate.start_time);
  const end = minutesOf(candidate.end_time);
  return itemsOn(items, candidate.date).filter(
    (item) => item.id !== candidate.id && minutesOf(item.start_time) < end && start < minutesOf(item.end_time)
  );
}

/**
 * The earliest gap of `durationMinutes` between `dayStart` and `dayEnd`,
 * searching from `fromDate` for `days` days. Skipped / moved blocks don't
 * block a slot. Returns null if the next `days` days are full.
 */
export function findFreeSlot({
  items,
  logs,
  fromDate,
  durationMinutes,
  days = 14,
  dayStart = "06:00",
  dayEnd = "22:30",
  earliestToday,
}: {
  items: ScheduleItem[];
  logs: Map<string, ScheduleLog>;
  fromDate: DateKey;
  durationMinutes: number;
  days?: number;
  dayStart?: string;
  dayEnd?: string;
  /** On the first day, don't suggest anything before this time (e.g. now). */
  earliestToday?: string;
}): { date: DateKey; start_time: string; end_time: string } | null {
  for (let i = 0; i < days; i++) {
    const date = addDays(fromDate, i);
    const busy = activeItemsOn(items, logs, date)
      .map((item) => ({ start: minutesOf(item.start_time), end: minutesOf(item.end_time) }))
      .sort((a, b) => a.start - b.start);
    let cursor = minutesOf(dayStart);
    if (i === 0 && earliestToday) cursor = Math.max(cursor, minutesOf(earliestToday));
    const limit = minutesOf(dayEnd);
    for (const b of [...busy, { start: limit, end: limit }]) {
      // Suggest tidy start times: the next quarter hour.
      const start = Math.ceil(cursor / 15) * 15;
      if (b.start - start >= durationMinutes && start + durationMinutes <= limit) {
        return { date, start_time: timeOf(start), end_time: timeOf(start + durationMinutes) };
      }
      cursor = Math.max(cursor, b.end);
    }
  }
  return null;
}
