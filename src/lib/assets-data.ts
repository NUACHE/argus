import {
  Bitcoin,
  Car,
  Gem,
  Home,
  Landmark,
  TreePine,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { convert, formatCurrencyParts, DISPLAY_CURRENCY, type CurrencyCode } from "@/lib/currency";

export type AssetCategory =
  | "Bank & Cash"
  | "Investments"
  | "Real Estate"
  | "Land"
  | "Vehicles"
  | "Crypto"
  | "Other";

export const assetCategories: AssetCategory[] = [
  "Bank & Cash",
  "Investments",
  "Real Estate",
  "Land",
  "Vehicles",
  "Crypto",
  "Other",
];

export const categoryColors: Record<AssetCategory, string> = {
  "Bank & Cash": "#7469e8",
  Investments: "#4f46c9",
  "Real Estate": "#143a73",
  Land: "#7a9b57",
  Vehicles: "#3b82f6",
  Crypto: "#f7931a",
  Other: "#8e8ba3",
};

export const categoryIcons: Record<AssetCategory, LucideIcon> = {
  "Bank & Cash": Landmark,
  Investments: TrendingUp,
  "Real Estate": Home,
  Land: TreePine,
  Vehicles: Car,
  Crypto: Bitcoin,
  Other: Gem,
};

export type Asset = {
  id: string;
  name: string;
  category: AssetCategory;
  account: string | null;
  balance: number;
  currency: CurrencyCode;
  change_percent: number;
};

function totalInDisplayCurrency(assets: Asset[]) {
  return assets.reduce((sum, a) => sum + convert(a.balance, a.currency, DISPLAY_CURRENCY), 0);
}

export function computeTotalAssets(assets: Asset[]) {
  return totalInDisplayCurrency(assets);
}

function sumByCategory(assets: Asset[], categories: AssetCategory[]) {
  return totalInDisplayCurrency(assets.filter((a) => categories.includes(a.category)));
}

export function computeBankCashBalance(assets: Asset[]) {
  return sumByCategory(assets, ["Bank & Cash"]);
}

// Balance-weighted average of each asset's own reported change_percent —
// there's no historical snapshot to compute a real period-over-period
// change from, so this blends what the user actually entered per asset.
function weightedChangePercent(assets: Asset[]) {
  const totalWeight = totalInDisplayCurrency(assets);
  if (totalWeight === 0) return 0;

  const weightedSum = assets.reduce(
    (sum, a) => sum + convert(a.balance, a.currency, DISPLAY_CURRENCY) * a.change_percent,
    0
  );
  return weightedSum / totalWeight;
}

const summaryGroups = [
  { label: "Total assets", categories: assetCategories },
  { label: "Cash & bank", categories: ["Bank & Cash"] as AssetCategory[] },
  { label: "Investments", categories: ["Investments"] as AssetCategory[] },
  {
    label: "Property & other",
    categories: ["Real Estate", "Land", "Vehicles", "Crypto", "Other"] as AssetCategory[],
  },
];

export function computeAssetSummary(assets: Asset[]) {
  return summaryGroups.map(({ label, categories }) => {
    const filtered = assets.filter((a) => categories.includes(a.category));
    const money = formatCurrencyParts(sumByCategory(assets, categories), DISPLAY_CURRENCY);
    const changePercent = weightedChangePercent(filtered);

    return {
      label,
      value: `~${money.whole}`,
      cents: money.cents,
      change: `${Math.abs(changePercent).toFixed(1)}%`,
      trend: changePercent >= 0 ? ("up" as const) : ("down" as const),
      positive: changePercent >= 0,
    };
  });
}

export function computeAssetAllocation(assets: Asset[]) {
  return assetCategories
    .map((category) => ({
      name: category,
      value: totalInDisplayCurrency(assets.filter((a) => a.category === category)),
      color: categoryColors[category],
    }))
    .filter((entry) => entry.value > 0);
}
