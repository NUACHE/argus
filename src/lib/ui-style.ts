"use client";

import * as React from "react";
import { UI_STYLE_KEY } from "@/lib/ui-style-script";

// The visual style ("classic" or "brutal"), separate from light/dark (which
// next-themes owns), so each style works in both modes. Stored per device and
// applied as <html data-style="…"> — by an inline script before first paint,
// so there's no flash of the other style.

export type UiStyle = "classic" | "brutal";

const CHANGE_EVENT = "argus-style-change";

export const uiStyleLabels: Record<UiStyle, string> = {
  classic: "Classic",
  brutal: "Neo-brutalism",
};

function read(): UiStyle {
  return document.documentElement.getAttribute("data-style") === "brutal" ? "brutal" : "classic";
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== UI_STYLE_KEY) return;
    apply(e.newValue === "brutal" ? "brutal" : "classic");
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function apply(style: UiStyle) {
  if (style === "brutal") document.documentElement.setAttribute("data-style", "brutal");
  else document.documentElement.removeAttribute("data-style");
}

export function setUiStyle(style: UiStyle) {
  apply(style);
  try {
    localStorage.setItem(UI_STYLE_KEY, style);
  } catch {
    // Private mode / storage disabled: the style still applies for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Current style; null during server render (unknown until the browser has it). */
export function useUiStyle(): UiStyle | null {
  return React.useSyncExternalStore(subscribe, read, () => null);
}
