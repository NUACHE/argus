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

// Fixed, hand-set approximate rates — NOT live exchange rates. Every amount
// is converted to USD first, then from USD into the display currency. Update
// these numbers directly if they drift too far from reality.
const RATE_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  GHS: 1 / 15, // ~15 GHS per 1 USD
  EUR: 1.08, // ~1 EUR = 1.08 USD
  GBP: 1.27, // ~1 GBP = 1.27 USD
  NGN: 1 / 1550, // ~1550 NGN per 1 USD
};

export function convert(amount: number, from: CurrencyCode, to: CurrencyCode) {
  if (from === to) return amount;
  const usd = amount * (RATE_TO_USD[from] ?? 1);
  return usd / (RATE_TO_USD[to] ?? 1);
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
