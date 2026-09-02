"use client";

import * as React from "react";
import { hydrateRates, type CurrencyCode } from "@/lib/currency";

// Pushes the server's already-fetched live exchange rates into the
// browser's separate copy of the currency module, so client-side
// re-renders (sorting a table, opening a dialog, etc.) don't silently fall
// back to the stale hand-set rate table after hydration.
export function RatesHydrator({
  rates,
  fetchedAtMs,
}: {
  rates: Record<CurrencyCode, number> | null;
  fetchedAtMs: number;
}) {
  React.useEffect(() => {
    hydrateRates(rates, fetchedAtMs);
  }, [rates, fetchedAtMs]);

  return null;
}
