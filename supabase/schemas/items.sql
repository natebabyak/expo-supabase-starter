create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  is_checked boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Groups a list's items the way a store is laid out. The app has the same ids
  -- in src/lib/categories.ts.
  category text not null default 'other'
  check (
    category in (
      'produce', 'bakery', 'dairy', 'meat', 'frozen', 'pantry', 'drinks', 'household', 'other'
    )
  )
);

create index items_list_id_created_at_idx on public.items (list_id, created_at);
create index items_created_by_idx on public.items (created_by);

create trigger broadcast_item_change
after insert or update or delete on public.items
for each row execute function private.broadcast_list_change();

-- Grant only what the app does. The policies below decide which rows.
revoke all on public.items from anon, authenticated;
grant select on public.items to authenticated;
grant insert (id, list_id, name, category) on public.items to authenticated;
grant update (name, is_checked, category) on public.items to authenticated;
grant delete on public.items to authenticated;

alter table public.items enable row level security;

create policy "Members can read items"
on public.items for select to authenticated
using (list_id in (select private.my_list_ids()));

create policy "Members can add items"
on public.items for insert to authenticated
with check (list_id in (select private.my_list_ids()));

create policy "Members can update items"
on public.items for update to authenticated
using (list_id in (select private.my_list_ids()))
with check (list_id in (select private.my_list_ids()));

create policy "Members can delete items"
on public.items for delete to authenticated
using (list_id in (select private.my_list_ids()));
