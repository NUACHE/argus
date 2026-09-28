import { cookies } from "next/headers";
import {
  MONTH_COOKIE,
  MONTH_STARTED_COOKIE,
  addMonthKey,
  calendarMonthKey,
  isValidMonthKey,
  suggestedStartMonth,
  type MonthKey,
} from "@/lib/month";

export async function getMonthContext() {
  const store = await cookies();
  const calendar = calendarMonthKey();
  const focusedRaw = store.get(MONTH_COOKIE)?.value;
  const startedRaw = store.get(MONTH_STARTED_COOKIE)?.value;
  const focused: MonthKey = isValidMonthKey(focusedRaw) ? focusedRaw : calendar;
  const started: MonthKey | null = isValidMonthKey(startedRaw) ? startedRaw : null;
  const suggested = suggestedStartMonth();

  return {
    calendar,
    focused,
    started,
    suggested,
    needsStart: started !== suggested,
    closingMonth: addMonthKey(suggested, -1),
  };
}
