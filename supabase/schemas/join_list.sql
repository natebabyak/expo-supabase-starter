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

revoke execute on function private.join_list(text) from public;
grant execute on function private.join_list(text) to authenticated;

-- The Data API endpoint for the function above.
create function public.join_list(code text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.join_list(code);
$$;

revoke execute on function public.join_list(text) from public, anon;
grant execute on function public.join_list(text) to authenticated;
