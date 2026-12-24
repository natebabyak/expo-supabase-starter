-- The bucket for profile pictures. It's public, so anyone with a file's URL can
-- view it. supabase/schemas/avatars.sql says who can write to it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
