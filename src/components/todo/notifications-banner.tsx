"use client";

import * as React from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  disablePushNotifications,
  enablePushNotifications,
  getExistingPushSubscription,
  isPushSupported,
} from "@/lib/push";
import { playReminderChime, unlockReminderSound } from "@/lib/reminder-sound";

type Status = "checking" | "unsupported" | "off" | "on";

export function NotificationsBanner() {
  const [status, setStatus] = React.useState<Status>("checking");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!isPushSupported()) {
        if (!cancelled) setStatus("unsupported");
        return;
      }
      const subscription = await getExistingPushSubscription();
      if (!cancelled) setStatus(subscription ? "on" : "off");
    }
    check();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") return null;

  const handleEnable = async () => {
    setLoading(true);
    setError(null);
    try {
      await enablePushNotifications();
      setStatus("on");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't enable notifications.");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    setLoading(true);
    setError(null);
    try {
      await disablePushNotifications();
      setStatus("off");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't turn off notifications.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-secondary/40 px-4 py-3">
      <div className="flex items-center gap-2.5 text-sm">
        {status === "on" ? (
          <Bell className="h-4 w-4 text-primary" />
        ) : (
          <BellOff className="h-4 w-4 text-muted-foreground" />
        )}
        <span className="text-foreground/80">
          {status === "unsupported" &&
            "This browser doesn't support push notifications for reminders."}
          {status === "off" &&
            "Turn on notifications to get reminders when they're due. A chime also plays if ARGUS is open."}
          {status === "on" &&
            "Reminders chime if ARGUS is open, and notify you even if the app is closed."}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {status !== "unsupported" && (
          <Button
            type="button"
            variant="ghost"
            className="h-8 rounded-full px-3 text-xs"
            onClick={() => {
              unlockReminderSound();
              void playReminderChime();
            }}
          >
            Test chime
          </Button>
        )}
        {status !== "unsupported" && (
          <Button
            type="button"
            variant={status === "on" ? "outline" : "default"}
            disabled={loading}
            onClick={status === "on" ? handleDisable : handleEnable}
            className="h-8 rounded-full px-4 text-xs"
          >
            {loading ? "Working..." : status === "on" ? "Turn off" : "Enable notifications"}
          </Button>
        )}
      </div>

      {error && <p className="w-full text-xs text-destructive">{error}</p>}
    </div>
  );
}
