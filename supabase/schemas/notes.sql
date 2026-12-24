-- The example resource: rows that only their owner can see or change. Copy this
-- file to start your own.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  body text not null default '' check (char_length(body) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_user_id_updated_at_idx on public.notes (user_id, updated_at desc);

create trigger set_updated_at
before update on public.notes
for each row execute function private.set_updated_at();

-- Grant only what the app does. The policies below decide which rows.
revoke all on public.notes from anon, authenticated;
grant select, delete on public.notes to authenticated;
grant insert (id, title, body) on public.notes to authenticated;
grant update (title, body) on public.notes to authenticated;

alter table public.notes enable row level security;

create policy "Users can read their notes"
on public.notes for select to authenticated
using (user_id = (select auth.uid()));

create policy "Users can create notes"
on public.notes for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update their notes"
on public.notes for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users can delete their notes"
on public.notes for delete to authenticated
using (user_id = (select auth.uid()));
