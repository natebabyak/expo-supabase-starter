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

create policy "Members can receive changes to their lists"
on realtime.messages for select to authenticated
using (
  realtime.messages.extension = 'broadcast'
  and exists (
    select 1 from private.my_list_ids() as list_id
    where 'list:' || list_id::text = (select realtime.topic())
  )
);
