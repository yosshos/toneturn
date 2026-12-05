-- Server fixtures for 20270109000000_toneturn_bug_reports.sql. DRY RUN ONLY:
--   begin;
--   \i supabase/migrations/20270109000000_toneturn_bug_reports.sql
--   \i tests/sql/bugReports.sql
--   rollback;
-- Every check is an `assert`; the first failure aborts with its fixture name. Fixture users are created inside the
-- transaction and vanish with the rollback. Run as the migration role (postgres).

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000b1', 'fx-bug-a@example.invalid'),
  ('00000000-0000-4000-8000-0000000000b2', 'fx-bug-b@example.invalid');

-- ---------------------------------------------------------------- bug-own-insert: A inserts without naming user_id
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}', true);
insert into public.toneturn_bug_reports (text, area, details, app_version)
  values ('The count-in did not start', 'exercise', '{"route":"lesson","midi":false}', '0.178.0');

-- ---------------------------------------------------------------- bug-rls: no read, no write as B, no update/delete
do $$ begin
  begin
    perform 1 from public.toneturn_bug_reports;
    assert false, 'bug-rls: a player could select';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.toneturn_bug_reports (user_id, text) values ('00000000-0000-4000-8000-0000000000b2', 'as somebody else');
    assert false, 'bug-rls: A inserted a row for B';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.toneturn_bug_reports (text) values ('abc');
    assert false, 'bug-check: a 3-character report was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.toneturn_bug_reports set text = 'changed text';
    assert false, 'bug-rls: a player could update';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.toneturn_bug_reports;
    assert false, 'bug-rls: a player could delete';
  exception when insufficient_privilege then null;
  end;
end $$;

-- ---------------------------------------------------------------- bug-cap: the 21st report in a day is refused
do $$ begin
  for i in 2..20 loop
    insert into public.toneturn_bug_reports (text) values ('report number ' || i);
  end loop;
  begin
    insert into public.toneturn_bug_reports (text) values ('report number 21');
    assert false, 'bug-cap: the 21st report went in';
  exception when raise_exception then null;
  end;
end $$;

reset role;
do $$ begin
  assert (select count(*) from public.toneturn_bug_reports where user_id = '00000000-0000-4000-8000-0000000000b1') = 20, 'bug-cap: A has 20 rows';
  assert (select area from public.toneturn_bug_reports where text = 'The count-in did not start') = 'exercise', 'bug-own-insert: area kept';
end $$;
