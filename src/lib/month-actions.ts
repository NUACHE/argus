"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { isValidMonthKey, MONTH_COOKIE, MONTH_STARTED_COOKIE, monthCookieOptions } from "@/lib/month";

export async function setViewedMonth(monthKey: string) {
  if (!isValidMonthKey(monthKey)) return;
  const store = await cookies();
  store.set(MONTH_COOKIE, monthKey, monthCookieOptions);
  revalidatePath("/", "layout");
}

export async function startMonth(monthKey: string) {
  if (!isValidMonthKey(monthKey)) return;
  const store = await cookies();
  store.set(MONTH_COOKIE, monthKey, monthCookieOptions);
  store.set(MONTH_STARTED_COOKIE, monthKey, monthCookieOptions);
  revalidatePath("/", "layout");
}
