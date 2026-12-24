-- Functions that bypass RLS live here, out of reach of the Data API.
create schema private;
grant usage on schema private to authenticated;

-- Keeps updated_at current.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function private.set_updated_at() from public;
