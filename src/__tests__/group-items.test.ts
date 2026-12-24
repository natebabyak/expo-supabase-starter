import { groupItems } from "@/lib/group-items";
import type { Item } from "@/lib/lists";

// Importing lists.ts would start the Supabase client, and only its types are used.
const item = (id: string, category: string, is_checked = false): Item => ({
  id,
  category,
  is_checked,
  name: id,
  list_id: "list",
  created_by: null,
  created_at: "2026-01-01T00:00:00Z",
});

test("groups items by aisle, with checked items last", () => {
  const rows = groupItems([
    item("milk", "dairy"),
    item("soap", "household", true),
    item("apple", "produce"),
  ]);

  expect(rows.map((row) => row.id)).toEqual([
    "produce",
    "apple",
    "dairy",
    "milk",
    "checked",
    "soap",
  ]);
});
