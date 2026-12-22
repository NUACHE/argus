"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { StyleSwitcher } from "@/components/style-switcher";

export function ThemePreferenceRow() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount-detection guard recommended by next-themes to avoid hydration mismatch
    setMounted(true);
  }, []);

  return (
    <>
      <div className="flex items-center justify-between gap-4 py-4">
        <div>
          <p className="font-medium">Appearance</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Choose how ARGUS looks on this device.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
              mounted && theme === "light"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            <Sun className="h-4 w-4" />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
              mounted && theme === "dark"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            <Moon className="h-4 w-4" />
            Dark
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-border/60 py-4">
        <div>
          <p className="font-medium">Style</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Classic, or Neo-brutalism: bold borders, hard shadows, flat colour. Works in light and dark.
          </p>
        </div>
        <StyleSwitcher size="md" className="w-auto bg-secondary" />
      </div>
    </>
  );
}
