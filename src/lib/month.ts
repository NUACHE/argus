export const MONTH_COOKIE = "argus-month";
export const MONTH_STARTED_COOKIE = "argus-month-started";

export const monthCookieOptions = {
  path: "/",
  maxAge: 60 * 60 * 24 * 400,
  sameSite: "lax" as const,
};

export type MonthKey = string;

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isValidMonthKey(value: string | null | undefined): value is MonthKey {
  return Boolean(value && MONTH_KEY.test(value));
}

export function calendarMonthKey(date = new Date()): MonthKey {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function addMonthKey(key: MonthKey, delta: number): MonthKey {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthRange(key: MonthKey) {
  const [year, month] = key.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return { start, end };
}

export function monthEndDate(key: MonthKey) {
  return new Date(monthRange(key).end.getTime() - 1);
}

export function formatMonthLabel(key: MonthKey, style: "long" | "short" = "long") {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: style,
    year: "numeric",
    timeZone: "UTC",
  });
}

export function isCalendarMonth(key: MonthKey, date = new Date()) {
  return key === calendarMonthKey(date);
}

/** Late in the month, offer the next one; otherwise the current calendar month. */
export function suggestedStartMonth(date = new Date()): MonthKey {
  const calendar = calendarMonthKey(date);
  if (date.getUTCDate() >= 22) return addMonthKey(calendar, 1);
  return calendar;
}
