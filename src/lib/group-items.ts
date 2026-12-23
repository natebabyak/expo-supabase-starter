import { CATEGORIES } from "./categories";
import type { Item } from "./lists";

export type Row =
  | { type: "header"; id: string; title: string }
  | { type: "item"; id: string; item: Item };

/** Items to buy under their category, then everything already checked off. */
export function groupItems(items: Item[]) {
  const toBuy = items.filter((item) => !item.is_checked);
  const groups = [
    ...CATEGORIES.map(({ id, label }) => ({
      id,
      title: label,
      items: toBuy.filter((item) => item.category === id),
    })),
    { id: "checked", title: "Checked off", items: items.filter((item) => item.is_checked) },
  ];

  return groups
    .filter((group) => group.items.length > 0)
    .flatMap<Row>((group) => [
      { type: "header", id: group.id, title: group.title },
      ...group.items.map((item): Row => ({ type: "item", id: item.id, item })),
    ]);
}
