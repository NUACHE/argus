"use client";

import * as React from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import {
  installReminderSoundUnlock,
  playReminderChime,
  notifyReminderFired,
  REMINDERS_CHANGED_EVENT,
} from "@/lib/reminder-sound";
import type { TodoItem } from "@/lib/todo-data";

type PendingReminder = Pick<TodoItem, "id" | "title" | "remind_at" | "is_done" | "reminder_sent">;

type DueBanner = {
  id: string;
  title: string;
  muted: boolean;
};

async function fetchPendingReminders() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("todo_items")
    .select("id, title, remind_at, is_done, reminder_sent")
    .not("remind_at", "is", null)
    .eq("reminder_sent", false)
    .eq("is_done", false);

  if (error) return [] as PendingReminder[];
  return (data ?? []) as PendingReminder[];
}

async function markReminderSent(id: string) {
  const supabase = createClient();
  await supabase.from("todo_items").update({ reminder_sent: true }).eq("id", id);
}

async function showSystemNotification(title: string, body: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    const options = {
      body,
      icon: "/pwa-icon?size=192",
      badge: "/pwa-icon?size=192",
      silent: false,
      requireInteraction: true,
      tag: `argus-todo-${title}`,
      renotify: true,
      data: { url: "/todos" },
    };
    if (registration) {
      await registration.showNotification(title, options);
      return;
    }
    new Notification(title, options);
  } catch {
    // Permission or platform limits — the in-app banner still shows.
  }
}

export function ReminderWatcher() {
  const [pending, setPending] = React.useState<PendingReminder[]>([]);
  const [banners, setBanners] = React.useState<DueBanner[]>([]);
  const firedRef = React.useRef(new Set<string>());
  const pendingRef = React.useRef(pending);

  React.useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  const fireReminder = React.useCallback(async (item: PendingReminder) => {
    const heard = await playReminderChime();
    await showSystemNotification("Reminder", item.title);
    notifyReminderFired(item.id, item.title);
    setBanners((prev) =>
      prev.some((banner) => banner.id === item.id)
        ? prev
        : [...prev, { id: item.id, title: item.title, muted: !heard }]
    );
    try {
      await markReminderSent(item.id);
    } catch {
      // Local chime already played; a retry on the next load is fine.
    }
    setPending((prev) => prev.filter((row) => row.id !== item.id));
  }, []);

  const fireDue = React.useCallback(() => {
    const now = Date.now();
    for (const item of pendingRef.current) {
      if (!item.remind_at || item.is_done || item.reminder_sent) continue;
      const key = `${item.id}:${item.remind_at}`;
      if (firedRef.current.has(key)) continue;
      if (new Date(item.remind_at).getTime() > now) continue;
      firedRef.current.add(key);
      void fireReminder(item);
    }
  }, [fireReminder]);

  React.useEffect(() => {
    return installReminderSoundUnlock();
  }, []);

  React.useEffect(() => {
    // setPending runs in the promise callback, not synchronously in the effect.
    const loadPending = () => void fetchPendingReminders().then(setPending);
    loadPending();
    const onChanged = () => loadPending();
    window.addEventListener(REMINDERS_CHANGED_EVENT, onChanged);

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== "argus:reminder") return;
      void playReminderChime();
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);

    return () => {
      window.removeEventListener(REMINDERS_CHANGED_EVENT, onChanged);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, []);

  React.useEffect(() => {
    fireDue();

    const upcoming = pending
      .map((item) => (item.remind_at ? new Date(item.remind_at).getTime() : NaN))
      .filter((time) => Number.isFinite(time) && time > Date.now())
      .sort((a, b) => a - b)[0];

    const timeout = upcoming
      ? window.setTimeout(fireDue, Math.min(upcoming - Date.now() + 80, 2_147_000_000))
      : undefined;
    const interval = window.setInterval(fireDue, 10_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") fireDue();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (timeout) window.clearTimeout(timeout);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pending, fireDue]);

  if (banners.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      {banners.map((banner) => (
        <div
          key={banner.id}
          className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-lg"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Bell className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Reminder</p>
            <p className="truncate text-sm text-muted-foreground">{banner.title}</p>
            {banner.muted ? (
              <p className="mt-0.5 text-xs text-muted-foreground">Tap play if you didn&apos;t hear the chime.</p>
            ) : null}
          </div>
          {banner.muted ? (
            <Button
              type="button"
              size="sm"
              className="rounded-full"
              onClick={() => {
                void playReminderChime();
                setBanners((prev) =>
                  prev.map((row) => (row.id === banner.id ? { ...row, muted: false } : row))
                );
              }}
            >
              Play
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={() => setBanners((prev) => prev.filter((row) => row.id !== banner.id))}
          >
            Dismiss
          </Button>
        </div>
      ))}
    </div>
  );
}
