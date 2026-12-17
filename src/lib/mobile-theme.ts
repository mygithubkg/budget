import {
  Utensils,
  ShoppingBag,
  ShoppingCart,
  Plane,
  Home,
  Zap,
  Film,
  Activity,
  Tag,
  DollarSign,
  LucideIcon,
} from "lucide-react";

export interface MobileCategoryTheme {
  id: string;
  name: string;
  flatBadge: string;
  containerTint: string;
  iconColor: string;
  gradient: string;
  lucideIconName: string;
  materialIcon: string;
  icon: LucideIcon;
  textColor: string;
}

/**
 * Unified 8-hue Editorial Swiss Ledger category styling
 * Consistent with CATEGORICAL_PALETTE in src/lib/constants.ts
 */
export const MOBILE_CATEGORIES: Record<string, MobileCategoryTheme> = {
  food: {
    id: "food",
    name: "Food & Dining",
    flatBadge: "#D9483B",
    containerTint: "rgba(217, 72, 59, 0.14)",
    iconColor: "#D9483B",
    gradient: "linear-gradient(135deg, #D9483B, #991B1B)",
    lucideIconName: "utensils",
    materialIcon: "restaurant",
    icon: Utensils,
    textColor: "#FFFFFF",
  },
  groceries: {
    id: "groceries",
    name: "Groceries",
    flatBadge: "#15803D",
    containerTint: "rgba(21, 128, 61, 0.14)",
    iconColor: "#15803D",
    gradient: "linear-gradient(135deg, #15803D, #065F46)",
    lucideIconName: "shopping-cart",
    materialIcon: "shopping_cart",
    icon: ShoppingCart,
    textColor: "#FFFFFF",
  },
  travel: {
    id: "travel",
    name: "Travel & Transport",
    flatBadge: "#2563EB",
    containerTint: "rgba(37, 99, 235, 0.14)",
    iconColor: "#2563EB",
    gradient: "linear-gradient(135deg, #2563EB, #1E40AF)",
    lucideIconName: "plane",
    materialIcon: "flight",
    icon: Plane,
    textColor: "#FFFFFF",
  },
  rent: {
    id: "rent",
    name: "Rent & Housing",
    flatBadge: "#B45309",
    containerTint: "rgba(180, 83, 9, 0.14)",
    iconColor: "#B45309",
    gradient: "linear-gradient(135deg, #B45309, #78350F)",
    lucideIconName: "home",
    materialIcon: "home",
    icon: Home,
    textColor: "#FFFFFF",
  },
  utilities: {
    id: "utilities",
    name: "Utilities & Bills",
    flatBadge: "#475569",
    containerTint: "rgba(71, 85, 105, 0.16)",
    iconColor: "#475569",
    gradient: "linear-gradient(135deg, #475569, #1E293B)",
    lucideIconName: "zap",
    materialIcon: "bolt",
    icon: Zap,
    textColor: "#FFFFFF",
  },
  entertainment: {
    id: "entertainment",
    name: "Entertainment",
    flatBadge: "#7C3AED",
    containerTint: "rgba(124, 58, 237, 0.14)",
    iconColor: "#7C3AED",
    gradient: "linear-gradient(135deg, #7C3AED, #5B21B6)",
    lucideIconName: "film",
    materialIcon: "movie",
    icon: Film,
    textColor: "#FFFFFF",
  },
  shopping: {
    id: "shopping",
    name: "Shopping",
    flatBadge: "#DB2777",
    containerTint: "rgba(219, 39, 119, 0.14)",
    iconColor: "#DB2777",
    gradient: "linear-gradient(135deg, #DB2777, #9D174D)",
    lucideIconName: "shopping-bag",
    materialIcon: "shopping_bag",
    icon: ShoppingBag,
    textColor: "#FFFFFF",
  },
  health: {
    id: "health",
    name: "Health & Fitness",
    flatBadge: "#0D9488",
    containerTint: "rgba(13, 148, 136, 0.14)",
    iconColor: "#0D9488",
    gradient: "linear-gradient(135deg, #0D9488, #115E59)",
    lucideIconName: "activity",
    materialIcon: "favorite",
    icon: Activity,
    textColor: "#FFFFFF",
  },
  income: {
    id: "income",
    name: "Income & Salary",
    flatBadge: "#15803D",
    containerTint: "rgba(21, 128, 61, 0.14)",
    iconColor: "#15803D",
    gradient: "linear-gradient(135deg, #15803D, #047857)",
    lucideIconName: "dollar-sign",
    materialIcon: "payments",
    icon: DollarSign,
    textColor: "#FFFFFF",
  },
  misc: {
    id: "misc",
    name: "Miscellaneous",
    flatBadge: "#475569",
    containerTint: "rgba(71, 85, 105, 0.16)",
    iconColor: "#475569",
    gradient: "linear-gradient(135deg, #475569, #334155)",
    lucideIconName: "tag",
    materialIcon: "sell",
    icon: Tag,
    textColor: "#FFFFFF",
  },
};

/**
 * Returns the unified category theme for any arbitrary category name.
 */
export function getMobileCategoryTheme(categoryName?: string): MobileCategoryTheme {
  if (!categoryName) return MOBILE_CATEGORIES.misc;
  const lower = categoryName.toLowerCase().trim();

  if (lower.includes("food") || lower.includes("dining") || lower.includes("restaurant") || lower.includes("cafe") || lower.includes("coffee") || lower.includes("swiggy") || lower.includes("zomato")) {
    return MOBILE_CATEGORIES.food;
  }
  if (lower.includes("groc") || lower.includes("market") || lower.includes("supermarket") || lower.includes("blinkit") || lower.includes("zepto") || lower.includes("instamart")) {
    return MOBILE_CATEGORIES.groceries;
  }
  if (lower.includes("travel") || lower.includes("transport") || lower.includes("flight") || lower.includes("uber") || lower.includes("ola") || lower.includes("taxi") || lower.includes("cab") || lower.includes("train") || lower.includes("hotel") || lower.includes("fuel") || lower.includes("petrol")) {
    return MOBILE_CATEGORIES.travel;
  }
  if (lower.includes("rent") || lower.includes("hous") || lower.includes("mortgage") || lower.includes("flat") || lower.includes("society")) {
    return MOBILE_CATEGORIES.rent;
  }
  if (lower.includes("util") || lower.includes("bill") || lower.includes("electric") || lower.includes("wifi") || lower.includes("phone") || lower.includes("recharge") || lower.includes("broadband") || lower.includes("water") || lower.includes("gas")) {
    return MOBILE_CATEGORIES.utilities;
  }
  if (lower.includes("entertain") || lower.includes("movie") || lower.includes("game") || lower.includes("stream") || lower.includes("netflix") || lower.includes("spotify") || lower.includes("subscrip")) {
    return MOBILE_CATEGORIES.entertainment;
  }
  if (lower.includes("health") || lower.includes("med") || lower.includes("doctor") || lower.includes("fit") || lower.includes("gym") || lower.includes("pharmacy") || lower.includes("hospital")) {
    return MOBILE_CATEGORIES.health;
  }
  if (lower.includes("income") || lower.includes("salary") || lower.includes("deposit") || lower.includes("wage") || lower.includes("interest") || lower.includes("dividend") || lower.includes("refund")) {
    return MOBILE_CATEGORIES.income;
  }
  if (lower.includes("shop") || lower.includes("cloth") || lower.includes("store") || lower.includes("retail") || lower.includes("amazon") || lower.includes("flipkart") || lower.includes("myntra") || lower.includes("shoes")) {
    return MOBILE_CATEGORIES.shopping;
  }

  return MOBILE_CATEGORIES.misc;
}
