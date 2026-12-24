-- Shared grocery lists. Everyone who joins a list with its invite code can see
-- and edit its items.

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  invite_code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index lists_created_by_idx on public.lists (created_by);

-- Creating a list makes you its first member.
create function private.add_list_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.list_members (list_id, user_id) values (new.id, new.created_by);
  end if;
  return null;
end;
$$;

revoke execute on function private.add_list_creator() from public;

create trigger add_list_creator
after insert on public.lists
for each row execute function private.add_list_creator();

-- Grant only what the app does. The policies below decide which rows.
revoke all on public.lists from anon, authenticated;
grant select on public.lists to authenticated;
grant insert (id, name) on public.lists to authenticated;

alter table public.lists enable row level security;

create policy "Members can read their lists"
on public.lists for select to authenticated
using (id in (select private.my_list_ids()));

create policy "Users can create lists"
on public.lists for insert to authenticated
with check (created_by = (select auth.uid()));
