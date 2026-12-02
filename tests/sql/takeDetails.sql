-- Server fixtures for 20270107000000_toneturn_take_details.sql. DRY RUN ONLY:
--   begin;
--   \i supabase/migrations/20270107000000_toneturn_take_details.sql
--   \i tests/sql/takeDetails.sql
--   rollback;
-- Every check is an `assert`; the first failure aborts with its fixture name. Fixture users are created inside the
-- transaction and vanish with the rollback. Run as the migration role (postgres); the RLS checks switch to
-- `authenticated` with a JWT subject and back.

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000d7', 'fx-detail-a@example.invalid'),
  ('00000000-0000-4000-8000-0000000000d8', 'fx-detail-b@example.invalid');

-- ---------------------------------------------------------------- detail-own-insert: A writes three kinds of rows
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d7","role":"authenticated"}', true);
insert into public.toneturn_take_details (user_id, kind, item_id, at, verdict, tempo, acc, d) values
  ('00000000-0000-4000-8000-0000000000d7', 'piece', 'pc-fixture', now() - interval '1 hour', 'not', 72, 0.91,
   '{"chunk":"c1","bars":[0,3],"stage":"build","hands":"both","sd":38.5,"hAbs":21,"why":"Bar 3: notes were missing","dur":9400}'),
  ('00000000-0000-4000-8000-0000000000d7', 'sung', 'ear-q-1', now() - interval '50 minutes', 'clean', 80, 1,
   '{"rule":"ear","form":"seq","pass":65,"notes":[[60,-12,0,40,"ok"],[64,8,-1,-30,"ok"]]}'),
  ('00000000-0000-4000-8000-0000000000d7', 'drill', 'scale-c-2oct', now() - interval '40 minutes', 'not', 96, 0.75,
   '{"wp":[[0,60,72],[1,62,74]],"octWrong":2,"rel":{"n":4,"early":1,"need":0.8,"mean":0.86,"worst":[[3,67,310,625]]},"why":"Wrong notes"}');
-- a repeat of the same key is ignored (the client's upsert: on conflict do nothing)
insert into public.toneturn_take_details (user_id, kind, item_id, at, verdict, d)
  select user_id, kind, item_id, at, 'clean', '{}' from public.toneturn_take_details where item_id = 'pc-fixture'
  on conflict do nothing;
do $$ begin
  assert (select count(*) from public.toneturn_take_details) = 3, 'detail-own-insert: A sees its 3 rows';
  assert (select verdict from public.toneturn_take_details where item_id = 'pc-fixture') = 'not', 'detail-own-insert: a repeat changes nothing';
end $$;

-- ---------------------------------------------------------------- detail-rls: A cannot write as B; B sees none of A's
do $$ begin
  begin
    insert into public.toneturn_take_details (user_id, kind, item_id, at, d) values ('00000000-0000-4000-8000-0000000000d8', 'drill', 'x', now(), '{}');
    assert false, 'detail-rls: A inserted a row for B';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.toneturn_take_details set verdict = 'clean';
    assert false, 'detail-rls: update is not granted';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d8","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.toneturn_take_details) = 0, 'detail-rls: B reads none of A''s rows';
  delete from public.toneturn_take_details;
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.toneturn_take_details where user_id = '00000000-0000-4000-8000-0000000000d7') = 3, 'detail-rls: B''s delete left A''s rows';
end $$;

-- ---------------------------------------------------------------- detail-checks: bad kind, oversized d
do $$ begin
  begin
    insert into public.toneturn_take_details (user_id, kind, item_id, at, d) values ('00000000-0000-4000-8000-0000000000d7', 'video', 'x', now(), '{}');
    assert false, 'detail-checks: an unknown kind';
  exception when check_violation then null;
  end;
  begin
    insert into public.toneturn_take_details (user_id, kind, item_id, at, d)
      values ('00000000-0000-4000-8000-0000000000d7', 'drill', 'x', now(), jsonb_build_object('s', (select string_agg(md5(i::text), '') from generate_series(1, 800) i)));
    assert false, 'detail-checks: a d of 8 KB or more';
  exception when check_violation then null;
  end;
end $$;

-- ---------------------------------------------------------------- detail-retention: older than 180 days goes on the next insert
insert into public.toneturn_take_details (user_id, kind, item_id, at, d) values
  ('00000000-0000-4000-8000-0000000000d7', 'drill', 'old', now() - interval '200 days', '{}');
do $$ begin
  assert not exists (select 1 from public.toneturn_take_details where item_id = 'old'), 'detail-retention: the 200-day-old row was pruned';
  assert (select count(*) from public.toneturn_take_details where user_id = '00000000-0000-4000-8000-0000000000d7') = 3, 'detail-retention: the recent rows stay';
end $$;

-- ---------------------------------------------------------------- detail-delete: the account's rows go with the auth user
delete from auth.users where id = '00000000-0000-4000-8000-0000000000d7';
do $$ begin
  assert not exists (select 1 from public.toneturn_take_details where user_id = '00000000-0000-4000-8000-0000000000d7'), 'detail-delete: cascade';
end $$;
