-- Server fixtures for the teacher view's privacy floors (SPEC-TEACHER-VIEW v32.5 §4.3; phase 0 + the phase-1 read).
-- DRY RUN ONLY:
--   begin;
--   \i supabase/migrations/20270102000000_toneturn_teacher_view_0.sql      -- if not applied yet
--   \i supabase/migrations/20270110000000_toneturn_teacher_view_0b.sql
--   \i supabase/migrations/20270110010000_toneturn_teacher_view_1.sql
--   \i tests/sql/teacherView0.sql
--   rollback;
-- Every check is an `assert`; the first failure aborts with its fixture name. Fixture users are created inside the
-- transaction and vanish with the rollback. Run as the migration role (postgres).
--
-- Cast: T teacher, T2 another teacher, S student who shares nothing extra (joined 3 days ago, practised before and
-- after joining), L a student who leaves, Q a member whose enrolment reads `left` (unreadable while still a member),
-- N a member with no practice at all, X a stranger.

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000007a1', 'fx-tv-t@example.invalid'),
  ('00000000-0000-4000-8000-0000000007a2', 'fx-tv-t2@example.invalid'),
  ('00000000-0000-4000-8000-0000000007b1', 'fx-tv-s@example.invalid'),
  ('00000000-0000-4000-8000-0000000007b2', 'fx-tv-l@example.invalid'),
  ('00000000-0000-4000-8000-0000000007b3', 'fx-tv-q@example.invalid'),
  ('00000000-0000-4000-8000-0000000007b4', 'fx-tv-n@example.invalid'),
  ('00000000-0000-4000-8000-0000000007c1', 'fx-tv-x@example.invalid');
insert into public.toneturn_profiles (id, display_name, birth_year, tz) values
  ('00000000-0000-4000-8000-0000000007a1', 'Teacher', 1980, 'UTC'),
  ('00000000-0000-4000-8000-0000000007a2', 'Other teacher', 1981, 'UTC'),
  ('00000000-0000-4000-8000-0000000007b1', 'Sam', 1995, 'UTC'),
  ('00000000-0000-4000-8000-0000000007b2', 'Lee', 1996, 'UTC'),
  ('00000000-0000-4000-8000-0000000007b3', 'Quinn', 1997, 'UTC'),
  ('00000000-0000-4000-8000-0000000007b4', 'Noa', 1998, 'UTC'),
  ('00000000-0000-4000-8000-0000000007c1', 'Stranger', 1990, 'UTC')
on conflict (id) do update set display_name = excluded.display_name, birth_year = excluded.birth_year, tz = excluded.tz;

insert into public.toneturn_classes (id, code, teacher, name, kind) values
  ('00000000-0000-4000-8000-00000000c1a5', 'FXTV01', '00000000-0000-4000-8000-0000000007a1', 'Fixture studio', 'group'),
  ('00000000-0000-4000-8000-00000000c2a5', 'FXTV02', '00000000-0000-4000-8000-0000000007a2', 'Other class', 'group');
insert into public.toneturn_class_members (class_id, user_id, joined_at) values
  ('00000000-0000-4000-8000-00000000c1a5', '00000000-0000-4000-8000-0000000007b1', now() - interval '3 days'),
  ('00000000-0000-4000-8000-00000000c1a5', '00000000-0000-4000-8000-0000000007b2', now() - interval '20 days'),
  ('00000000-0000-4000-8000-00000000c1a5', '00000000-0000-4000-8000-0000000007b3', now() - interval '20 days'),
  ('00000000-0000-4000-8000-00000000c1a5', '00000000-0000-4000-8000-0000000007b4', now() - interval '1 day');

-- practice: S before joining (10 days ago, 20 min) and after (yesterday: 10 min + one 3 s row, unknown duration);
-- L and Q after joining; vocal items on S both sides of the floor
insert into public.toneturn_lesson_results (user_id, session_id, lesson_id, lesson_version, first_try, total, xp, completed_at, duration_ms, items) values
  ('00000000-0000-4000-8000-0000000007b1', 'fx-tv-s-pre', 'scales-c', 1, 5, 5, 10, now() - interval '10 days', 1200000, '[{"skill":"technique","score":0.9}]'),
  ('00000000-0000-4000-8000-0000000007b1', 'fx-tv-s-post', 'scales-c', 1, 4, 5, 10, date_trunc('day', now()) - interval '1 day' + interval '10 hours', 600000, '[{"skill":"technique","score":0.5}]'),
  ('00000000-0000-4000-8000-0000000007b1', 'fx-tv-s-post2', 'scales-c', 1, 1, 1, 2, date_trunc('day', now()) - interval '1 day' + interval '10 hours 20 minutes', 3000, '[]'),
  ('00000000-0000-4000-8000-0000000007b2', 'fx-tv-l-post', 'scales-c', 1, 3, 3, 6, now() - interval '2 days', 300000, '[]'),
  ('00000000-0000-4000-8000-0000000007b3', 'fx-tv-q-post', 'scales-c', 1, 3, 3, 6, now() - interval '2 days', 300000, '[]');
insert into public.toneturn_progress_snapshots (user_id, day, data) values
  ('00000000-0000-4000-8000-0000000007b1', (now() at time zone 'UTC')::date - 10, '{"practised": true, "minutes": {"technique": 20}, "dev": {"d1": {"min": {"technique": 20}}}}'),
  ('00000000-0000-4000-8000-0000000007b1', (now() at time zone 'UTC')::date - 1, '{"practised": true, "minutes": {"technique": 4}, "dev": {"d1": {"min": {"technique": 4}}}, "seq": 7}'),
  ('00000000-0000-4000-8000-0000000007b2', (now() at time zone 'UTC')::date - 2, '{"practised": true, "minutes": {"technique": 5}}');
insert into public.toneturn_class_assignments (id, class_id, lesson_id, due_on, kind) values
  ('00000000-0000-4000-8000-00000000a551', '00000000-0000-4000-8000-00000000c1a5', 'scales-c', null, 'lesson');
insert into public.toneturn_class_submissions (id, assignment_id, user_id, created_at, score, minutes) values
  ('00000000-0000-4000-8000-00000000500b', '00000000-0000-4000-8000-00000000a551', '00000000-0000-4000-8000-0000000007b1', now() - interval '1 day', 0.8, 12),
  ('00000000-0000-4000-8000-00000000500c', '00000000-0000-4000-8000-00000000a551', '00000000-0000-4000-8000-0000000007b2', now() - interval '2 days', 0.7, 9);

-- Q: still a member, but the enrolment reads `left` (no read)
update public.toneturn_teacher_students set status = 'left'
 where teacher = '00000000-0000-4000-8000-0000000007a1' and student = '00000000-0000-4000-8000-0000000007b3';

-- ---------------------------------------------------------------- tv-floor-null-denies, tv-can-read-needs-membership
do $$ begin
  assert public.toneturn_join_floor('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007c1') is null, 'tv-floor-null-denies: a stranger has a floor';
  assert not public.toneturn_teacher_can_read2('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007c1'), 'tv-floor-null-denies: a stranger is readable';
  assert not public.toneturn_teacher_can_read2('00000000-0000-4000-8000-0000000007a2', '00000000-0000-4000-8000-0000000007b1'), 'tv-can-read: another teacher reads S';
  assert not public.toneturn_teacher_can_read2('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007b3'), 'tv-can-read: a left enrolment is readable';
  assert public.toneturn_teacher_can_read2('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007b1'), 'tv-can-read: S is not readable';
  assert public.toneturn_join_floor('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007b1') = (now() at time zone 'UTC')::date - 3, 'tv-floor: S floor is the join day';
end $$;

-- ---------------------------------------------------------------- as T
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000007a1","role":"authenticated"}', true);

-- tv-myclasses-floor, tv-friend-floor, named exceptions, tv-no-zero-leak
do $$
declare
  c jsonb := (public.toneturn_my_classes() -> 'teaching') -> 0;
  s jsonb;
  q jsonb;
  n jsonb;
begin
  select x into s from jsonb_array_elements(c -> 'students') x where x ->> 'user_id' = '00000000-0000-4000-8000-0000000007b1';
  select x into q from jsonb_array_elements(c -> 'students') x where x ->> 'user_id' = '00000000-0000-4000-8000-0000000007b3';
  select x into n from jsonb_array_elements(c -> 'students') x where x ->> 'user_id' = '00000000-0000-4000-8000-0000000007b4';
  assert s is not null, 'tv-myclasses: S is listed';
  assert (s ->> 'days_14')::int = 1, 'tv-myclasses-floor: the pre-join practice day counts (days_14 = ' || (s ->> 'days_14') || ')';
  assert (select count(*) from jsonb_array_elements(s -> 'practice_28') x where x ? 'p') = 1, 'tv-myclasses-floor: practice_28 holds a pre-join day';
  assert not exists (select 1 from jsonb_array_elements(s -> 'practice_28') x where (x ->> 'd')::date < (now() at time zone 'UTC')::date - 3), 'tv-myclasses-floor: a pre-join day in practice_28';
  assert not exists (select 1 from jsonb_array_elements(s -> 'practice_28') x where x -> 'm' = '0'::jsonb), 'tv-no-zero-leak: a 0-minute day in practice_28';
  assert (s ->> 'minutes_7')::numeric = 10, 'tv-measured-minutes: S minutes_7 is ' || (s ->> 'minutes_7') || ', want 10 (3 s row unknown, snapshot 4 < rows 10)';
  assert s ->> 'floor_day' = to_char((now() at time zone 'UTC')::date - 3, 'YYYY-MM-DD'), 'tv-myclasses: floor_day';
  assert s -> 'rating' = 'null'::jsonb and s -> 'lessons_done' = 'null'::jsonb and s -> 'last_active' = 'null'::jsonb and s -> 'skills' = 'null'::jsonb,
    'tv-named-exceptions: rating / lessons / last_active / skills served';
  assert s ? 'week_xp' and s ? 'streak' and s ? 'league' and s ? 'course_levels', 'tv-friend-floor: the profile line fields are missing';
  assert s -> 'league' = 'null'::jsonb, 'tv-league-from-leagues-table: no row this week must be null, not 0';
  assert s ->> 'last_practice_part' in ('morning', 'afternoon', 'evening', 'night'), 'tv-part-of-day: last_practice_part is not a part of day';
  assert s ->> 'last_practice_day' ~ '^\d{4}-\d{2}-\d{2}$', 'tv-myclasses: last_practice_day is a day';
  -- the unreadable member: id, name and readable=false only (no zero, no NULL-valued profile keys)
  assert q is not null and (select array_agg(k order by k) from jsonb_object_keys(q) k) = array['name', 'readable', 'user_id'],
    'tv-no-zero-leak: an unreadable member leaks keys: ' || q::text;
  -- the member with no practice: null last day, 0-day count only as a count, no practised days
  assert n -> 'last_practice_day' = 'null'::jsonb, 'tv-no-zero-leak: N last_practice_day must be null';
  assert jsonb_array_length(n -> 'practice_28') = 0, 'tv-no-zero-leak: N has practice days';
  assert n -> 'last_practice_part' = 'null'::jsonb, 'tv-no-zero-leak: N part of day must be null';
  assert not exists (select 1 from jsonb_array_elements(c -> 'students') x where x ->> 'user_id' = '00000000-0000-4000-8000-0000000007c1'),
    'tv-myclasses: a stranger is listed';
  assert length((s -> 'course_levels')::text) <= 512, 'tv-myclasses-payload-bound: course_levels projection over 512 bytes';
end $$;

-- tv-class-snapshots-floor, tv-projection-no-device
do $$ begin
  assert not exists (select 1 from public.toneturn_class_snapshots('00000000-0000-4000-8000-00000000c1a5', (now() at time zone 'UTC')::date - 30) s
                     where s.user_id = '00000000-0000-4000-8000-0000000007b1' and s.day < (now() at time zone 'UTC')::date - 3),
    'tv-class-snapshots-floor: a pre-join day is served';
  assert exists (select 1 from public.toneturn_class_snapshots('00000000-0000-4000-8000-00000000c1a5', (now() at time zone 'UTC')::date - 30) s
                 where s.user_id = '00000000-0000-4000-8000-0000000007b1'), 'tv-class-snapshots-floor: the post-join day is missing';
  assert not exists (select 1 from public.toneturn_class_snapshots('00000000-0000-4000-8000-00000000c1a5', (now() at time zone 'UTC')::date - 30) s
                     where s.data ? 'dev' or s.data ? 'seq'), 'tv-class-snapshots-projected: device fields are served';
  assert not exists (select 1 from public.toneturn_class_snapshots('00000000-0000-4000-8000-00000000c1a5', (now() at time zone 'UTC')::date - 30) s
                     where s.user_id = '00000000-0000-4000-8000-0000000007b3'), 'tv-class-snapshots: an unreadable member is served';
end $$;

-- tv-detail-created-at-day-string, tv-detail-no-minutes
do $$
declare
  d jsonb := public.toneturn_class_detail('00000000-0000-4000-8000-00000000c1a5');
  sub jsonb := (((d -> 'assignments') -> 0) -> 'submissions') -> 0;
begin
  assert not d ? 'minutes', 'tv-detail: the class minutes map is served';
  assert sub ->> 'created_at' ~ '^\d{4}-\d{2}-\d{2}$', 'tv-detail-created-at-day-string: ' || coalesce(sub ->> 'created_at', 'null');
  assert not sub ? 'minutes' and sub ? 'part', 'tv-detail: submission minutes served or part missing';
  assert (select bool_and(x ->> 'joined_at' ~ '^\d{4}-\d{2}-\d{2}$') from jsonb_array_elements(d -> 'students') x), 'tv-detail: joined_at is not a date';
end $$;

-- tv-class-vocal-floored: S's pre-join technique item does not count
do $$ begin
  assert (select (x ->> 'takes')::int from jsonb_array_elements(public.toneturn_class_vocal('00000000-0000-4000-8000-00000000c1a5')) x where x ->> 'name' = 'Sam') = 1,
    'tv-class-vocal-floored: S takes include a pre-join row';
  assert not exists (select 1 from jsonb_array_elements(public.toneturn_class_vocal('00000000-0000-4000-8000-00000000c1a5')) x where x ->> 'name' = 'Quinn'),
    'tv-class-vocal-floored: an unreadable member is served';
end $$;

-- tv-teacher-rpc-keys + floor on every set
do $$
declare
  r jsonb := public.toneturn_teacher_student('00000000-0000-4000-8000-0000000007b1', (now() at time zone 'UTC')::date - 30);
begin
  assert (select array_agg(k order by k) from jsonb_object_keys(r) k)
       = array['days', 'enrolment', 'levels', 'profile', 'sessions', 'snapshots', 'starts', 'submissions', 'tests'], 'tv-teacher-rpc-keys: ' || (select string_agg(k, ',') from jsonb_object_keys(r) k);
  assert not (r -> 'enrolment') ? 'private_note', 'tv-teacher-rpc-keys: the private note is served';
  assert not exists (select 1 from jsonb_array_elements(r -> 'days') x where (x ->> 'day')::date < (now() at time zone 'UTC')::date - 3), 'tv-teacher-student-floor: a pre-join day';
  assert not exists (select 1 from jsonb_array_elements(r -> 'snapshots') x where (x ->> 'day')::date < (now() at time zone 'UTC')::date - 3), 'tv-teacher-student-floor: a pre-join snapshot';
  assert not exists (select 1 from jsonb_array_elements(r -> 'sessions') x where (x ->> 'day')::date < (now() at time zone 'UTC')::date - 3), 'tv-teacher-student-floor: a pre-join session';
  assert jsonb_array_length(r -> 'sessions') = 1, 'tv-sessions-gap45: the two rows 20 min apart are one session';
  assert ((r -> 'sessions') -> 0 ->> 'unknown')::boolean, 'tv-sessions: the 3 s row makes the session partly unmeasured';
  assert not exists (select 1 from jsonb_array_elements(r -> 'snapshots') x where (x -> 'data') ? 'dev'), 'tv-teacher-student: device fields served';
  assert not exists (select 1 from jsonb_array_elements(r -> 'sessions') x where x ? 'completed_at' or x ? 'first_try'), 'tv-teacher-student: row-level times or counts';
end $$;

-- a stranger to the student, and another teacher's class
do $$ begin
  begin
    perform public.toneturn_teacher_student('00000000-0000-4000-8000-0000000007c1', null);
    assert false, 'tv-teacher-student: a stranger was readable';
  exception when raise_exception then null;
  end;
  begin
    perform 1 from public.toneturn_class_snapshots('00000000-0000-4000-8000-00000000c2a5', current_date - 30);
    assert false, 'tv-class-snapshots: another teacher''s class was readable';
  exception when raise_exception then null;
  end;
end $$;

-- ---------------------------------------------------------------- L leaves (as L), then T reads nothing of L
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000007b2","role":"authenticated"}', true);
select public.toneturn_share_history('00000000-0000-4000-8000-0000000007a1', true);
reset role;
delete from public.toneturn_class_members where class_id = '00000000-0000-4000-8000-00000000c1a5' and user_id = '00000000-0000-4000-8000-0000000007b2';
do $$ begin
  assert (select status from public.toneturn_teacher_students where teacher = '00000000-0000-4000-8000-0000000007a1' and student = '00000000-0000-4000-8000-0000000007b2') = 'left',
    'tv-leave: the enrolment is not left';
  assert not (select share_history from public.toneturn_teacher_students where teacher = '00000000-0000-4000-8000-0000000007a1' and student = '00000000-0000-4000-8000-0000000007b2'),
    'tv-share-history-reset-on-leave';
  assert not public.toneturn_teacher_can_read2('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007b2'), 'tv-left-unreadable: can_read after leaving';
end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000007a1","role":"authenticated"}', true);
do $$ begin
  begin
    perform public.toneturn_teacher_student('00000000-0000-4000-8000-0000000007b2', null);
    assert false, 'tv-left-unreadable: teacher_student served a left student';
  exception when raise_exception then null;
  end;
  begin
    perform public.toneturn_class_comment('00000000-0000-4000-8000-00000000500c', 'Nice', 'good');
    assert false, 'tv-comment-needs-can-read: commented on a left student';
  exception when raise_exception then null;
  end;
  begin
    perform public.toneturn_teacher_set_student('00000000-0000-4000-8000-0000000007b2', null, null, 'active', false);
    assert false, 'tv-left-no-reactivate: a left student was set active';
  exception when raise_exception then null;
  end;
  assert not exists (select 1 from jsonb_array_elements(public.toneturn_class_detail('00000000-0000-4000-8000-00000000c1a5') -> 'assignments') a,
                                   jsonb_array_elements(a -> 'submissions') s where s ->> 'user_id' = '00000000-0000-4000-8000-0000000007b2'),
    'tv-detail-left: a left student''s submission is served (P3)';
  assert not exists (select 1 from public.toneturn_class_snapshots('00000000-0000-4000-8000-00000000c1a5', current_date - 30) s
                     where s.user_id = '00000000-0000-4000-8000-0000000007b2'), 'tv-left-unreadable: snapshots served';
  assert not exists (select 1 from jsonb_array_elements(((public.toneturn_my_classes() -> 'teaching') -> 0) -> 'students') x
                     where x ->> 'user_id' = '00000000-0000-4000-8000-0000000007b2'), 'tv-left-unreadable: my_classes lists L';
  -- the comment on S still works (can_read)
  perform public.toneturn_class_comment('00000000-0000-4000-8000-00000000500b', 'Good tempo', 'good');
end $$;

-- ---------------------------------------------------------------- T2 reads nothing of T's students
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000007a2","role":"authenticated"}', true);
do $$ begin
  begin
    perform public.toneturn_teacher_student('00000000-0000-4000-8000-0000000007b1', null);
    assert false, 'tv-can-read: T2 read S';
  exception when raise_exception then null;
  end;
  begin
    perform public.toneturn_class_comment('00000000-0000-4000-8000-00000000500b', 'x', null);
    assert false, 'tv-comment-needs-can-read: T2 commented on S';
  exception when raise_exception then null;
  end;
  assert (select count(*) from jsonb_array_elements(public.toneturn_class_vocal('00000000-0000-4000-8000-00000000c1a5'))) = 0, 'tv-class-vocal: T2 sees T''s class';
end $$;

-- internal helpers stay internal
do $$ begin
  begin
    perform public.toneturn_measured_minutes('00000000-0000-4000-8000-0000000007b1', current_date - 7, current_date, 'UTC');
    assert false, 'tv-internal: measured_minutes is callable by authenticated';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.toneturn_teacher_row('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-00000000c1a5', '00000000-0000-4000-8000-0000000007b1');
    assert false, 'tv-internal: teacher_row is callable by authenticated';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- tv-search-path-empty
do $$ begin
  assert not exists (
    select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('toneturn_class_median', 'toneturn_class_median_on', 'toneturn_class_set_median', 'toneturn_class_snapshots',
                        'toneturn_snapshot_put', 'toneturn_drill_items_get', 'toneturn_drill_items_put', 'toneturn_class_detail',
                        'toneturn_my_classes', 'toneturn_class_vocal', 'toneturn_class_comment', 'toneturn_teacher_student')
      and not (coalesce(p.proconfig, '{}') @> array['search_path=""']) and not (coalesce(p.proconfig, '{}') @> array['search_path='''''])),
    'tv-search-path-empty: a teacher function runs with a non-empty search_path';
end $$;
