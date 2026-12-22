"use client";

import * as React from "react";
import { todayDateKey, type DateKey } from "@/lib/dates";

const noopSubscribe = () => () => {};

/**
 * "Today" in the browser's timezone. On the server (where the user's
 * timezone is unknown) it's null, so date-dependent views render once
 * hydrated instead of flashing the server's date.
 */
export function useToday(): DateKey | null {
  return React.useSyncExternalStore(noopSubscribe, todayDateKey, () => null);
}
