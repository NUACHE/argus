"use client";

import * as React from "react";
import type { GoalOption } from "@/lib/schedule-data";

/** Life goals the schedule's block forms can link to, without prop-drilling through every row. */
const GoalOptionsContext = React.createContext<GoalOption[]>([]);

export const GoalOptionsProvider = GoalOptionsContext.Provider;

export function useGoalOptions() {
  return React.useContext(GoalOptionsContext);
}
