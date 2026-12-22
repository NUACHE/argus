// Date helpers shared by the schedule, goals and reviews.
//
// Dates are passed around as local "YYYY-MM-DD" keys — the same shape as a
// Postgres `date` — so they compare as strings and never drift across
// timezones the way a Date at midnight UTC would.

export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export const daysOfWeek: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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

/** Local date key of a timestamp (e.g. a contribution's occurred_at). */
export function dateKeyOf(iso: string): DateKey {
  return toDateKey(new Date(iso));
}

/** Inclusive number of days between two date keys. */
export function daysBetween(from: DateKey, to: DateKey) {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000) + 1;
}
