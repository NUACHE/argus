"use client";

import { cn } from "@/lib/utils";
import { setUiStyle, uiStyleLabels, useUiStyle, type UiStyle } from "@/lib/ui-style";

const options: { value: UiStyle; short: string }[] = [
  { value: "classic", short: "Classic" },
  { value: "brutal", short: "Brutal" },
];

/** Classic ↔ Neo-brutalism. Independent of light/dark. */
export function StyleSwitcher({ size = "sm", className }: { size?: "sm" | "md"; className?: string }) {
  const style = useUiStyle();
  return (
    <div className={cn("flex items-center gap-1 rounded-full bg-accent p-1", className)} role="radiogroup" aria-label="Visual style">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={style === o.value}
          aria-label={uiStyleLabels[o.value]}
          onClick={() => setUiStyle(o.value)}
          className={cn(
            "flex flex-1 items-center justify-center rounded-full font-medium transition-colors",
            size === "sm" ? "h-8 text-xs" : "h-9 px-3 text-sm",
            style === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground"
          )}
        >
          {size === "md" ? uiStyleLabels[o.value] : o.short}
        </button>
      ))}
    </div>
  );
}
