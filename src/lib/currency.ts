export type CurrencyCode = "USD" | "GHS" | "EUR" | "GBP" | "NGN";

export const currencyOptions: { code: CurrencyCode; label: string }[] = [
  { code: "GHS", label: "GHS — Ghanaian Cedi" },
  { code: "USD", label: "USD — US Dollar" },
  { code: "EUR", label: "EUR — Euro" },
  { code: "GBP", label: "GBP — British Pound" },
  { code: "NGN", label: "NGN — Nigerian Naira" },
];

// The currency aggregate totals (e.g. on the Assets page) are converted into.
export const DISPLAY_CURRENCY: CurrencyCode = "GHS";

// Fixed approximate rates — a snapshot taken 2026-09-02, used only until the
// first live fetch succeeds (see below), and again any time a later live
// fetch fails. Every amount is converted to USD first, then from USD into
// the display currency.
const FALLBACK_RATE_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  GHS: 1 / 11.27, // ~11.27 GHS per 1 USD
  EUR: 1.159, // ~1 EUR = 1.16 USD
  GBP: 1.352, // ~1 GBP = 1.35 USD
  NGN: 1 / 1332.6, // ~1332.6 NGN per 1 USD
};

// Free, keyless exchange-rate API (no signup) that happens to cover GHS and
// NGN, which most free FX APIs don't: https://www.exchangerate-api.com/docs/free
const LIVE_RATES_URL = "https://open.er-api.com/v6/latest/USD";
// The upstream API itself only refreshes once every 24h, so there's no
// benefit to polling more often than this.
const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;

let liveRateToUsd: Record<CurrencyCode, number> | null = null;
let lastFetchedAt = 0;
let fetchInFlight: Promise<void> | null = null;

// Fire-and-forget: safe to call on every request. Keeps `convert()` fully
// synchronous (it's called from dozens of places, including live UI previews
// in client components) by refreshing a module-level cache in the
// background instead of making every call site async.
export function refreshLiveRates() {
  if (fetchInFlight) return fetchInFlight;
  if (Date.now() - lastFetchedAt < REFRESH_INTERVAL_MS) return;

  fetchInFlight = fetch(LIVE_RATES_URL)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data || data.result !== "success" || !data.rates) return;
      const rates = data.rates as Record<string, number>;
      const codes = Object.keys(FALLBACK_RATE_TO_USD) as CurrencyCode[];

      // The API returns "units of X per 1 USD" — invert to match our
      // "USD per 1 unit of X" convention.
      const next: Partial<Record<CurrencyCode, number>> = {};
      for (const code of codes) {
        if (typeof rates[code] === "number" && rates[code] > 0) {
          next[code] = code === "USD" ? 1 : 1 / rates[code];
        }
      }

      if (Object.keys(next).length === codes.length) {
        liveRateToUsd = next as Record<CurrencyCode, number>;
        lastFetchedAt = Date.now();
      }
    })
    .catch(() => {
      // Offline / API down — keep using whatever rates we already have.
    })
    .finally(() => {
      fetchInFlight = null;
    });

  return fetchInFlight;
}

// Blocks only on the very first call after a cold start (when we have no
// rates yet at all) so the first page ever rendered doesn't silently show
// numbers based on the stale fallback table. Every call after that is a
// non-blocking background refresh, same as `refreshLiveRates` alone.
export async function ensureFreshRates() {
  if (lastFetchedAt === 0) {
    await refreshLiveRates();
  } else {
    refreshLiveRates();
  }
}

export function getRatesInfo() {
  return {
    isLive: liveRateToUsd !== null,
    lastUpdated: lastFetchedAt ? new Date(lastFetchedAt) : null,
  };
}

export function getLiveRatesSnapshot() {
  return liveRateToUsd;
}

// `currency.ts` is bundled separately for the server and for the browser
// (it's imported by both Server and Client Components), so each side has
// its own independent copy of the module-level cache above — a live rate
// fetched on the server never reaches the browser's copy on its own. This
// lets a Client Component (see RatesHydrator) push the server's snapshot
// into the browser's copy once, right after hydration.
export function hydrateRates(rates: Record<CurrencyCode, number> | null, fetchedAtMs: number) {
  if (!rates || fetchedAtMs <= lastFetchedAt) return;
  liveRateToUsd = rates;
  lastFetchedAt = fetchedAtMs;
}

export function convert(amount: number, from: CurrencyCode, to: CurrencyCode) {
  if (from === to) return amount;
  const rates = liveRateToUsd ?? FALLBACK_RATE_TO_USD;
  const usd = amount * (rates[from] ?? 1);
  return usd / (rates[to] ?? 1);
}

// A "~GHS 1,234.00"-style label for showing the display-currency equivalent
// next to an amount that's in some other currency — null when the amount is
// already in the display currency, since the conversion would be redundant.
export function convertedAmountLabel(amount: number, currency: CurrencyCode) {
  if (currency === DISPLAY_CURRENCY) return null;
  return `~${formatCurrency(convert(amount, currency, DISPLAY_CURRENCY), DISPLAY_CURRENCY)}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

// Abbreviated form (e.g. "GHS 192.8K") for tight spaces like a donut center.
export function formatCurrencyCompact(amount: number, currency: CurrencyCode) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

// Same as formatCurrency, but split into a "whole" and "cents" segment so
// callers can render the cents in a muted style (matches formatMoneyParts).
export function formatCurrencyParts(amount: number, currency: CurrencyCode) {
  let parts: Intl.NumberFormatPart[];
  try {
    parts = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).formatToParts(amount);
  } catch {
    return { whole: `${currency} ${Math.trunc(amount).toLocaleString()}`, cents: "" };
  }

  let whole = "";
  let cents = "";
  let inFraction = false;
  for (const part of parts) {
    if (part.type === "decimal") {
      inFraction = true;
      cents += part.value;
    } else if (inFraction) {
      cents += part.value;
    } else {
      whole += part.value;
    }
  }
  return { whole, cents };
}
