"use client";

import * as React from "react";
import type { ScheduleItem, ScheduleLog } from "@/lib/schedule-data";

/**
 * The schedule's blocks and logs, for dialogs that need to check clashes or
 * find a free slot without the data being threaded through every row.
 */
type ScheduleData = { items: ScheduleItem[]; logs: Map<string, ScheduleLog> };

const ScheduleDataContext = React.createContext<ScheduleData>({ items: [], logs: new Map() });

export const ScheduleDataProvider = ScheduleDataContext.Provider;

export function useScheduleData() {
  return React.useContext(ScheduleDataContext);
}
