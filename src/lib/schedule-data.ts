import {
  BookOpen,
  Briefcase,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  Heart,
  Rocket,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { colorForCategory } from "@/lib/categories";

export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export const daysOfWeek: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const dayLabels: Record<DayOfWeek, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------
// Dates are passed around as local "YYYY-MM-DD" keys — the same shape as a
// Postgres `date` — so they compare as strings and never drift across
// timezones the way a Date at midnight UTC would.

export type DateKey = string;

export function toDateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayDateKey(): DateKey {
  return toDateKey(new Date());
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function dayOfWeekFor(key: DateKey): DayOfWeek {
  // getDay(): 0 = Sunday … 6 = Saturday
  return daysOfWeek[(fromDateKey(key).getDay() + 6) % 7];
}

/** Monday of the week containing `key`. */
export function startOfWeek(key: DateKey): DateKey {
  return addDays(key, -daysOfWeek.indexOf(dayOfWeekFor(key)));
}

export function weekDates(key: DateKey): DateKey[] {
  const monday = startOfWeek(key);
  return daysOfWeek.map((_, i) => addDays(monday, i));
}

export function formatDateLong(key: DateKey) {
  return fromDateKey(key).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(key: DateKey) {
  return fromDateKey(key).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatWeekRange(key: DateKey) {
  const days = weekDates(key);
  const first = fromDateKey(days[0]);
  const last = fromDateKey(days[6]);
  const sameMonth = first.getMonth() === last.getMonth();
  const start = first.toLocaleDateString("en-GB", sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" });
  const end = last.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${start} – ${end}`;
}

// Categories are free text, same reasoning as Goals — nothing else in the
// app matches against them, so there's no reason to lock the list down.
export const suggestedScheduleCategories = [
  "Project",
  "Work",
  "Study",
  "Meal",
  "Fitness",
  "Life",
  "Game",
  "Campus",
];

const knownScheduleCategoryColors: Record<string, string> = {
  Project: "#7c6fd4",
  Work: "#4a8fd4",
  Study: "#9b7fe8",
  Meal: "#3aaa6a",
  Fitness: "#e87a30",
  Life: "#b0ae9e",
  Game: "#d45a8a",
  Campus: "#2a7d6e",
};

const knownScheduleCategoryIcons: Record<string, LucideIcon> = {
  Project: Rocket,
  Work: Briefcase,
  Study: BookOpen,
  Meal: Utensils,
  Fitness: Dumbbell,
  Life: Heart,
  Game: Gamepad2,
  Campus: GraduationCap,
};

export function colorForScheduleCategory(category: string) {
  return knownScheduleCategoryColors[category] ?? colorForCategory(category);
}

export function iconForScheduleCategory(category: string): LucideIcon {
  return knownScheduleCategoryIcons[category] ?? Heart;
}

export type ScheduleItem = {
  id: string;
  day_of_week: DayOfWeek;
  start_time: string; // "HH:MM:SS" from Postgres time
  end_time: string;
  title: string;
  sub: string | null;
  category: string;
  /** Set for a one-off block; null for a recurring weekly block. */
  date: DateKey | null;
  starts_on: DateKey | null;
  ends_on: DateKey | null;
  rescheduled_from: string | null;
};

export const scheduleItemColumns =
  "id, day_of_week, start_time, end_time, title, sub, category, date, starts_on, ends_on, rescheduled_from";

export type ScheduleStatus = "done" | "missed" | "skipped" | "rescheduled";

export type ScheduleLog = {
  id: string;
  item_id: string;
  date: DateKey;
  status: ScheduleStatus;
  moved_item_id: string | null;
};

export const scheduleLogColumns = "id, item_id, date, status, moved_item_id";

export const statusLabels: Record<ScheduleStatus, string> = {
  done: "Done",
  missed: "Missed",
  skipped: "Skipped",
  rescheduled: "Rescheduled",
};

export function isRecurring(item: ScheduleItem) {
  return item.date === null;
}

/** Whether `item` happens on `key` — one-offs on their date, recurring blocks on their weekday within their active range. */
export function occursOn(item: ScheduleItem, key: DateKey) {
  if (item.date) return item.date === key;
  if (item.day_of_week !== dayOfWeekFor(key)) return false;
  if (item.starts_on && key < item.starts_on) return false;
  if (item.ends_on && key > item.ends_on) return false;
  return true;
}

export function itemsOn(items: ScheduleItem[], key: DateKey) {
  return sortByStartTime(items.filter((item) => occursOn(item, key)));
}

export function logKey(itemId: string, date: DateKey) {
  return `${itemId}|${date}`;
}

export function indexLogs(logs: ScheduleLog[]) {
  return new Map(logs.map((log) => [logKey(log.item_id, log.date), log]));
}

/**
 * Completion summary for one date. Rescheduled and skipped blocks are left
 * out of the denominator — moving or consciously dropping a block isn't a
 * failure, and the moved copy is counted on the day it lands on.
 */
export function summarizeDay(items: ScheduleItem[], logs: Map<string, ScheduleLog>, key: DateKey) {
  let done = 0;
  let missed = 0;
  let open = 0;
  for (const item of itemsOn(items, key)) {
    const status = logs.get(logKey(item.id, key))?.status;
    if (status === "done") done += 1;
    else if (status === "missed") missed += 1;
    else if (!status) open += 1;
  }
  const counted = done + missed + open;
  return { done, missed, open, counted, rate: counted === 0 ? null : done / counted };
}

export type DayNote = {
  day_of_week: DayOfWeek;
  note: string;
};

function formatTime(value: string) {
  const [h, m] = value.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

export function formatTimeRange(item: Pick<ScheduleItem, "start_time" | "end_time">) {
  return `${formatTime(item.start_time)} – ${formatTime(item.end_time)}`;
}

export function sortByStartTime(items: ScheduleItem[]) {
  return [...items].sort((a, b) => a.start_time.localeCompare(b.start_time));
}
