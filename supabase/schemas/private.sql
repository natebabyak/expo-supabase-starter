-- Helpers that bypass RLS live here, out of reach of the Data API.
create schema private;
grant usage on schema private to authenticated;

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

revoke execute on function private.my_list_ids() from public;
grant execute on function private.my_list_ids() to authenticated;
