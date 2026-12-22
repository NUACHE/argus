"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutGrid,
  ArrowLeftRight,
  Wallet,
  Target,
  CircleDollarSign,
  BarChart2,
  CalendarClock,
  ListChecks,
  NotebookPen,
  Settings,
  TrendingUp,
  HelpCircle,
  LogOut,
  Sun,
  Moon,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { StyleSwitcher } from "@/components/style-switcher";

const navItems = [
  { label: "Dashboard", icon: LayoutGrid, href: "/" },
  { label: "Transactions", icon: ArrowLeftRight, href: "/transactions" },
  { label: "Assets", icon: Wallet, href: "/assets" },
  { label: "Goals", icon: Target, href: "/goals" },
  { label: "Budget", icon: CircleDollarSign, href: "/budget" },
  { label: "Analytics", icon: BarChart2, href: "/analytics" },
  { label: "Schedule", icon: CalendarClock, href: "/schedule" },
  { label: "Progress", icon: TrendingUp, href: "/progress" },
  { label: "Reflect", icon: NotebookPen, href: "/reflect" },
  { label: "To-do", icon: ListChecks, href: "/todos" },
  { label: "Settings", icon: Settings, href: "/settings" },
];

export function DashboardSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Supabase isn't configured yet — fall through and just navigate away.
    }
    router.push("/login");
    router.refresh();
  };

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount-detection guard recommended by next-themes to avoid hydration mismatch
    setMounted(true);
  }, []);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col justify-between border-r border-border/60 bg-card px-4 py-6">
      <div>
        <div className="mb-8 flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-primary">
              <span className="text-lg font-bold">A</span>
            </div>
            <span className="text-lg font-bold tracking-tight">ARGUS</span>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={onNavigate}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-accent lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = item.href !== null && pathname === item.href;
            const Icon = item.icon;
            const className = cn(
              "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-foreground/70 hover:bg-accent hover:text-foreground"
            );

            if (item.href === null) {
              return (
                <button key={item.label} type="button" onClick={onNavigate} className={className}>
                  <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                  {item.label}
                </button>
              );
            }

            return (
              <Link key={item.label} href={item.href} onClick={onNavigate} className={className}>
                <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-1">
        <Link
          href="/help"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
            pathname === "/help"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-foreground/70 hover:bg-accent hover:text-foreground"
          )}
        >
          <HelpCircle className="h-4.5 w-4.5" />
          Help
        </Link>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            handleLogout();
          }}
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-foreground/70 hover:bg-accent hover:text-foreground"
        >
          <LogOut className="h-4.5 w-4.5" />
          Log out
        </button>

        <div className="mt-3 flex items-center gap-1 rounded-full bg-accent p-1">
          <button
            type="button"
            onClick={() => setTheme("light")}
            aria-label="Light mode"
            className={cn(
              "flex h-9 flex-1 items-center justify-center rounded-full transition-colors",
              mounted && theme === "light"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            <Sun className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            aria-label="Dark mode"
            className={cn(
              "flex h-9 flex-1 items-center justify-center rounded-full transition-colors",
              mounted && theme === "dark"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            <Moon className="h-4 w-4" />
          </button>
        </div>
        <StyleSwitcher className="mt-1.5" />
      </div>
    </aside>
  );
}
