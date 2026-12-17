import { getMobileCategoryTheme } from "@/lib/mobile-theme";

describe("Editorial Swiss Ledger Category Theme Mapping", () => {
  it("should return food category theme for food and dining keywords", () => {
    const theme = getMobileCategoryTheme("Food & Dining");
    expect(theme.id).toBe("food");
    expect(theme.flatBadge).toBe("#D9483B");
    expect(theme.gradient).toContain("#D9483B");
    expect(theme.lucideIconName).toBe("utensils");
  });

  it("should return travel category theme for flight, transport, uber", () => {
    const flightTheme = getMobileCategoryTheme("Flight to Berlin");
    expect(flightTheme.id).toBe("travel");
    expect(flightTheme.flatBadge).toBe("#2563EB");
    expect(flightTheme.lucideIconName).toBe("plane");

    const uberTheme = getMobileCategoryTheme("Uber Ride");
    expect(uberTheme.id).toBe("travel");
  });

  it("should return groceries category theme for groceries and supermarket", () => {
    const theme = getMobileCategoryTheme("Supermarket Groceries");
    expect(theme.id).toBe("groceries");
    expect(theme.flatBadge).toBe("#15803D");
    expect(theme.lucideIconName).toBe("shopping-cart");
  });

  it("should fallback gracefully to misc theme for unknown categories", () => {
    const theme = getMobileCategoryTheme("Some Custom Unmatched Thing");
    expect(theme.id).toBe("misc");
    expect(theme.flatBadge).toBe("#475569");
    expect(theme.lucideIconName).toBe("tag");
  });
});
