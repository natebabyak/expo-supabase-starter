begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a"}';

insert into public.lists (id, name) values ('10000000-0000-0000-0000-000000000000', 'Weekly');
insert into public.items (list_id, name) values ('10000000-0000-0000-0000-000000000000', 'Milk');
select results_eq(
  $$select count(*) from public.items where list_id = '10000000-0000-0000-0000-000000000000'$$,
  array[1::bigint],
  'members see items');

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000b"}';
select is_empty(
  $$select 1 from public.lists where id = '10000000-0000-0000-0000-000000000000'$$,
  'others cannot see the list'
);
select is_empty(
  $$select 1 from public.items where list_id = '10000000-0000-0000-0000-000000000000'$$,
  'others cannot see its items'
);
select throws_ok(
  $$insert into public.items (list_id, name)
    values ('10000000-0000-0000-0000-000000000000', 'Eggs')$$,
  '42501',
  null,
  'others cannot add items'
);

-- Deleting accounts, as the delete-account function does.
reset role;
insert into public.list_members (list_id, user_id)
values ('10000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b');

delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select isnt_empty(
  $$select 1 from public.lists where id = '10000000-0000-0000-0000-000000000000'$$,
  'a shared list outlives one member'
);

delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
select is_empty(
  $$select 1 from public.lists where id = '10000000-0000-0000-0000-000000000000'$$,
  'a list with no members is deleted'
);

select * from finish();
rollback;
