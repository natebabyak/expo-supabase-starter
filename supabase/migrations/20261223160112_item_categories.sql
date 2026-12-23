-- Groups a list's items the way a store is laid out. The app has the same ids in
-- src/lib/categories.ts.
alter table public.items
add column category text not null default 'other'
check (
  category in (
    'produce', 'bakery', 'dairy', 'meat', 'frozen', 'pantry', 'drinks', 'household', 'other'
  )
);

grant insert (category), update (category) on public.items to authenticated;
