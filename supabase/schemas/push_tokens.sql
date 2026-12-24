-- The devices that the send-push function can reach.

create table public.push_tokens (
  token text primary key check (char_length(token) <= 200),
  user_id uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create index push_tokens_user_id_idx on public.push_tokens (user_id);

revoke all on public.push_tokens from anon, authenticated;
grant select, delete on public.push_tokens to authenticated;

alter table public.push_tokens enable row level security;

create policy "Users can read their push tokens"
on public.push_tokens for select to authenticated
using (user_id = (select auth.uid()));

create policy "Users can delete their push tokens"
on public.push_tokens for delete to authenticated
using (user_id = (select auth.uid()));

-- A token belongs to a device, so it moves to whoever signed in there last. That
-- means changing a row that may be someone else's, so this runs as the owner.
create function private.register_push_token(push_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in';
  end if;

  insert into public.push_tokens (token, user_id)
  values (push_token, (select auth.uid()))
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end;
$$;

revoke execute on function private.register_push_token(text) from public;
grant execute on function private.register_push_token(text) to authenticated;

-- The Data API endpoint for the function above.
create function public.register_push_token(push_token text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.register_push_token(push_token);
$$;

revoke execute on function public.register_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;
