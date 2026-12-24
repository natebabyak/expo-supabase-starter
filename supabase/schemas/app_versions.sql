-- The oldest version of the app that may still run. Empty means every version
-- may. To force an update, add a row in the dashboard.

create table public.app_versions (
  platform text primary key check (platform in ('ios', 'android')),
  min_version text not null check (min_version ~ '^\d+(\.\d+){0,2}$')
);

revoke all on public.app_versions from anon, authenticated;
grant select on public.app_versions to anon, authenticated;

alter table public.app_versions enable row level security;

create policy "Anyone can read the minimum versions"
on public.app_versions for select to anon, authenticated
using (true);
