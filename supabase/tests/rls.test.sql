begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a"}';

insert into public.profiles (display_name) values ('Ada');
select public.register_push_token('ExponentPushToken[device]');
select results_eq(
  $$select display_name from public.profiles$$, array['Ada'], 'owners see their profile'
);
select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('00000000-0000-0000-0000-00000000000b', 'Forged')$$,
  '42501', null, 'users cannot create a profile for someone else'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('avatars', '00000000-0000-0000-0000-00000000000b/a.jpg')$$,
  '42501', null, 'users cannot upload into another user''s folder'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('avatars', '00000000-0000-0000-0000-00000000000a/a.jpg')$$,
  'users can upload into their own folder'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000b"}';
select is_empty($$select 1 from public.profiles$$, 'others cannot see profiles');
select is_empty(
  $$update public.profiles set display_name = 'Stolen' returning 1$$,
  'others cannot change profiles'
);

-- The same device, now signed in as someone else.
select public.register_push_token('ExponentPushToken[device]');
select results_eq(
  $$select count(*) from public.push_tokens$$, array[1::bigint],
  'a push token moves to the latest user of the device'
);

set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$select 1 from public.profiles$$, '42501', null, 'signed out users see no profiles'
);
select lives_ok($$select 1 from public.app_versions$$, 'anyone can read the minimum versions');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is_empty($$select 1 from public.profiles$$, 'deleting a user deletes their profile');

select * from finish();
rollback;
