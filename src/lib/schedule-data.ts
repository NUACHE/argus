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

export function todayKey(): DayOfWeek {
  const raw = new Date().toLocaleDateString("en-US", { weekday: "short" });
  return daysOfWeek.find((d) => raw.startsWith(d)) ?? "Mon";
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
};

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

export function groupByDay(items: ScheduleItem[]): Record<DayOfWeek, ScheduleItem[]> {
  const grouped = Object.fromEntries(daysOfWeek.map((d) => [d, [] as ScheduleItem[]])) as Record<
    DayOfWeek,
    ScheduleItem[]
  >;
  for (const item of items) {
    grouped[item.day_of_week]?.push(item);
  }
  for (const day of daysOfWeek) {
    grouped[day] = sortByStartTime(grouped[day]);
  }
  return grouped;
}
