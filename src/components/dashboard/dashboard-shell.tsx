"use client";

import * as React from "react";
import { Menu } from "lucide-react";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { ReminderWatcher } from "@/components/todo/reminder-watcher";
import { cn } from "@/lib/utils";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background lg:p-8">
      <div data-slot="shell" className="relative flex h-screen w-full max-w-[1600px] overflow-hidden bg-card lg:h-[calc(100vh-4rem)] lg:rounded-[2rem] lg:shadow-2xl">
        {open && (
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          />
        )}

        <div
          className={cn(
            "fixed inset-y-0 left-0 z-50 transition-transform duration-200 lg:static lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <DashboardSidebar onNavigate={() => setOpen(false)} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3 lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground/70 hover:bg-accent"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <span className="text-base font-bold tracking-tight">ARGUS</span>
          </div>

          <div className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">{children}</div>
        </div>
        <ReminderWatcher />
      </div>
    </main>
  );
}
