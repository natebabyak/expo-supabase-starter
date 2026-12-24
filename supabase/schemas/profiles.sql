-- What the app knows about a user beyond sign-in. The row is created the first
-- time they save their profile. The avatar is a file in the "avatars" bucket,
-- which a migration creates.

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text check (char_length(btrim(display_name)) between 1 and 50),
  avatar_path text check (char_length(avatar_path) <= 200),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, display_name, avatar_path) on public.profiles to authenticated;
-- An upsert also sets the id, to the value it already has.
grant update (id, display_name, avatar_path) on public.profiles to authenticated;

alter table public.profiles enable row level security;

create policy "Users can read their profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "Users can create their profile"
on public.profiles for insert to authenticated
with check (id = (select auth.uid()));

create policy "Users can update their profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));
