/** In the order they're shown. The ids match the check on `items.category`. */
export const CATEGORIES = [
  { id: "produce", label: "Produce" },
  { id: "bakery", label: "Bakery" },
  { id: "dairy", label: "Dairy & eggs" },
  { id: "meat", label: "Meat & fish" },
  { id: "frozen", label: "Frozen" },
  { id: "pantry", label: "Pantry" },
  { id: "drinks", label: "Drinks" },
  { id: "household", label: "Household" },
  { id: "other", label: "Other" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id);
