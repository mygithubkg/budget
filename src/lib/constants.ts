export const DEFAULT_CATEGORIES: string[] = [
  "Food",
  "Groceries",
  "Travel/Transport",
  "Rent",
  "Utilities",
  "Entertainment",
  "Shopping",
  "Health/Medical",
  "Education",
  "Salary/Income",
  "Miscellaneous",
];

export const SUPPORTED_CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { code: "AED", symbol: "AED", name: "UAE Dirham" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
];

/**
 * Unified 8-hue Editorial Swiss Ledger Categorical Palette
 * Shared across Recharts, category badges, and mobile cards.
 */
export const LEDGER_PALETTE = [
  "#D9483B", // Food & Dining (Terracotta Crimson)
  "#15803D", // Groceries (Botanical Green)
  "#2563EB", // Travel & Transport (Cobalt)
  "#B45309", // Rent & Housing (Umber Brass)
  "#475569", // Utilities & Bills (Slate)
  "#7C3AED", // Entertainment (Deep Violet)
  "#DB2777", // Shopping (Berry Rose)
  "#0D9488", // Health & Medical (Teal)
];

export const CATEGORICAL_PALETTE = LEDGER_PALETTE;

export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#D9483B",
  "Food & Dining": "#D9483B",
  Groceries: "#15803D",
  "Travel/Transport": "#2563EB",
  Travel: "#2563EB",
  Transport: "#2563EB",
  Rent: "#B45309",
  Utilities: "#475569",
  Entertainment: "#7C3AED",
  Shopping: "#DB2777",
  "Health/Medical": "#0D9488",
  Health: "#0D9488",
  Healthcare: "#0D9488",
  Education: "#B45309",
  "Salary/Income": "#15803D",
  Salary: "#15803D",
  Income: "#15803D",
  Investment: "#2563EB",
  Miscellaneous: "#475569",
  General: "#475569",
};

export const DEFAULT_CATEGORY_COLOR = "#475569";
