import {
  ArrowLeftRight,
  Briefcase,
  Car,
  Coffee,
  Film,
  Gift,
  Globe2,
  Heart,
  Home,
  MoreHorizontal,
  Package,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Repeat,
  type LucideIcon,
} from "lucide-react";

// Shared category list used by both Transactions and Budget, so a budget's
// category can match real transaction categories and "spent" can be
// computed from actual transactions rather than tracked separately.
export const categoryOptions = [
  "Salary",
  "Cashback",
  "Refund",
  "Investment",
  "Rent",
  "Food & Groceries",
  "Cafe & Restaurants",
  "Shopping",
  "Subscription",
  "Transportation",
  "Health & Beauty",
  "Entertainment",
  "Traveling",
  "Money transfer",
  "Miscellaneous",
  "Other",
];

const categoryPalette = [
  "#7469e8",
  "#4f46c9",
  "#3b82f6",
  "#12b76a",
  "#f7931a",
  "#d6449b",
  "#0891b2",
  "#e0575b",
];

export function colorForCategory(category: string) {
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
  }
  return categoryPalette[hash % categoryPalette.length];
}

const categoryIcons: Record<string, LucideIcon> = {
  Salary: Briefcase,
  Cashback: Gift,
  Refund: RotateCcw,
  Investment: TrendingUp,
  Rent: Home,
  "Food & Groceries": ShoppingCart,
  "Cafe & Restaurants": Coffee,
  Shopping: ShoppingBag,
  Subscription: Repeat,
  Transportation: Car,
  "Health & Beauty": Heart,
  Entertainment: Film,
  Traveling: Globe2,
  "Money transfer": ArrowLeftRight,
  Miscellaneous: Package,
  Other: MoreHorizontal,
};

export function iconForCategory(category: string): LucideIcon {
  return categoryIcons[category] ?? MoreHorizontal;
}
