-- Shared grocery lists. Everyone who joins a list with its invite code can see
-- and edit its items.

-- Helpers that bypass RLS live here, out of reach of the Data API.
create schema private;
grant usage on schema private to authenticated;

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  invite_code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.list_members (
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  is_checked boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index lists_created_by_idx on public.lists (created_by);
create index list_members_user_id_idx on public.list_members (user_id);
create index items_list_id_created_at_idx on public.items (list_id, created_at);
create index items_created_by_idx on public.items (created_by);

-- The lists the current user belongs to. Security definer, so that the policy
-- on list_members can use it without recursing into itself.
create function private.my_list_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select list_id from public.list_members where user_id = (select auth.uid());
$$;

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

create trigger add_list_creator
after insert on public.lists
for each row execute function private.add_list_creator();

-- A list nobody belongs to can't be reached again, so delete it.
create function private.delete_empty_list()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Lock first, so two members leaving at once can't both see the other one.
  perform 1 from public.lists where id = old.list_id for update;
  if not exists (select 1 from public.list_members where list_id = old.list_id) then
    delete from public.lists where id = old.list_id;
  end if;
  return null;
end;
$$;

create trigger delete_empty_list
after delete on public.list_members
for each row execute function private.delete_empty_list();

-- Joining has to read a list the user can't see yet, so it runs as the owner.
create function private.join_list(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in';
  end if;

  select id into found_id from public.lists where invite_code = upper(btrim(code));
  if found_id is null then
    raise exception 'No list has that invite code';
  end if;

  insert into public.list_members (list_id, user_id)
  values (found_id, (select auth.uid()))
  on conflict do nothing;

  return found_id;
end;
$$;

-- The Data API endpoint for the function above.
create function public.join_list(code text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.join_list(code);
$$;

revoke execute on all functions in schema private from public;
grant execute on function private.my_list_ids() to authenticated;
grant execute on function private.join_list(text) to authenticated;
revoke execute on function public.join_list(text) from public, anon;
grant execute on function public.join_list(text) to authenticated;

-- Grant only what the app does. RLS below decides which rows.
revoke all on public.lists, public.list_members, public.items from anon, authenticated;
grant select on public.lists, public.list_members, public.items to authenticated;
grant insert (id, name) on public.lists to authenticated;
grant insert (id, list_id, name) on public.items to authenticated;
grant update (name, is_checked) on public.items to authenticated;
grant delete on public.list_members, public.items to authenticated;

alter table public.lists enable row level security;
alter table public.list_members enable row level security;
alter table public.items enable row level security;

create policy "Members can read their lists"
on public.lists for select to authenticated
using (id in (select private.my_list_ids()));

create policy "Users can create lists"
on public.lists for insert to authenticated
with check (created_by = (select auth.uid()));

create policy "Members can see who is on their lists"
on public.list_members for select to authenticated
using (list_id in (select private.my_list_ids()));

create policy "Members can leave a list"
on public.list_members for delete to authenticated
using (user_id = (select auth.uid()));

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

-- Live updates: every change tells the list's private channel to refetch.
-- The message carries no row data.
create function private.broadcast_list_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    '{}'::jsonb,
    'changed',
    'list:' || (case when tg_op = 'DELETE' then old.list_id else new.list_id end)::text,
    true
  );
  return null;
end;
$$;

revoke execute on function private.broadcast_list_change() from public;

create trigger broadcast_item_change
after insert or update or delete on public.items
for each row execute function private.broadcast_list_change();

create trigger broadcast_member_change
after insert or delete on public.list_members
for each row execute function private.broadcast_list_change();

create policy "Members can receive changes to their lists"
on realtime.messages for select to authenticated
using (
  realtime.messages.extension = 'broadcast'
  and exists (
    select 1 from private.my_list_ids() as list_id
    where 'list:' || list_id::text = (select realtime.topic())
  )
);
