create table public.list_members (
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

create index list_members_user_id_idx on public.list_members (user_id);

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

revoke execute on function private.delete_empty_list() from public;

create trigger delete_empty_list
after delete on public.list_members
for each row execute function private.delete_empty_list();

create trigger broadcast_member_change
after insert or delete on public.list_members
for each row execute function private.broadcast_list_change();

-- Grant only what the app does. The policies below decide which rows.
revoke all on public.list_members from anon, authenticated;
grant select on public.list_members to authenticated;
grant delete on public.list_members to authenticated;

alter table public.list_members enable row level security;

create policy "Members can see who is on their lists"
on public.list_members for select to authenticated
using (list_id in (select private.my_list_ids()));

create policy "Members can leave a list"
on public.list_members for delete to authenticated
using (user_id = (select auth.uid()));
