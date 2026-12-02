-- SPEC-TEACHER-VIEW v32.5 §4.3, phase 0 (`…_teacher_view_0`): the shared server helpers, the privacy floors and the
-- teacher's placed starts. NOT APPLIED — dry-run first (memory owner-blanket-ok: `begin; <this file>; <checks>; rollback;`).
--
-- ORDER (SOCIAL v2.6 §6): after PM `20261231000000_toneturn_progress_model.sql` (not in this branch yet; nothing here
-- reads it) and SOCIAL S0 `20270101000000_toneturn_social_v2_helpers.sql`; before SOCIAL S1 `20270103000000`, which owns
-- the final bodies of `toneturn_friends`, the league, week XP, `class_board`, `class_settings`, `quest_view`, the feed and
-- `practised_on` (it calls the helpers defined here). Safe to re-run (create or replace / if not exists).
--
-- IN THIS FILE (complete per §4.3):
--   1. `toneturn_result_kind` (RESULT_KIND_VERSION 1, the client's engine/resultKind.ts) and `toneturn_test_of`
--      (engine/sessionIds.ts testOf), both internal and immutable; `toneturn_progress_cutoff`;
--   2. the streak's results branch, one rule with the client (owner 2026-12-01): every result row counts except `reward`
--      (games, piece coach, level tests and practice-log rows count). The client caps self-reported days
--      (progress.ts capSelfDays, ≤ 2 per rolling 7 days beside a measured day); the server fallback does not (the spec
--      keeps server parity at "not reward"; listed as an expected divergence in tv-server-streak-matches-client). The
--      daily and freeze / repair branches are unchanged; the `dev.practised` branch arrives with the §4.4 snapshot units;
--   3. `toneturn_profiles_settings_union`: a BEFORE UPDATE trigger that unions `streakWeeklyLog`, `dailyMinutesLog`,
--      `weekStartLog` (by from, + course) and `purchases` (by id) of OLD and NEW, so no whole-object push drops an entry;
--   4. the floors and the read gate: `teacher_students.share_history`, `toneturn_join_floor`, `toneturn_class_floor`,
--      `toneturn_teacher_can_read2` (internal) / `toneturn_teacher_can_read`, `toneturn_share_history`; leave and class
--      delete reset `share_history`; `toneturn_teacher_set_student` refuses any change to a `left` row;
--   5. the class week: `toneturn_classes.week_tz`, `week_start` and `toneturn_class_set_week` (validated);
--   6. the teacher's placed starts (M8): `toneturn_teacher_starts` (RLS: the student reads its own rows; no write
--      grants) and `toneturn_teacher_set_start` (can_read2, a fixed axis list per course, level 0..8, voice ≤ 7);
--   7. `search_path = ''` on `drill_items_get` / `drill_items_put` (bodies qualified; the snapshot / median functions get
--      theirs with their §4.4 replacement);
--   8. the phase-0 tables created empty (RLS on, no grants): `toneturn_board_days`, `toneturn_item_days`,
--      `toneturn_snapshot_bulk_log`.
--
-- NOT IN THIS FILE (they depend on the §4.4 snapshot units — `dev`, day-row units, stamps, budgets — which are TV phase 0
-- pass 3, BUILD-TV-PHASE0 "Snapshot dev, day-row units, budgets…"): `toneturn_measured_minutes`, the 5-argument
-- `toneturn_week_measure` (with 'days' from board_days), `toneturn_shown_streak`, `toneturn_snapshot_project`, the new
-- `snapshot_put` overload / `put_many` / the legacy `snapshot_put` replacement and the v1-row conversion,
-- `class_snapshots`, `class_detail`, `class_median`, `my_classes` with the friend floor and practice fields,
-- `class_vocal` floored, `class_comment` gated, the parent-digest rebuild (`digest_links`, `digest`, `digest_snapshots`),
-- `item_day_put(_many)`. The reward set's four server readers with `xp-carry` follow with them (the client keeps
-- XP_CARRY_LIVE = false until then).
--
-- DRY-RUN CHECKS (inside the transaction):
--   • tv-kind-parity-sql (SQL half): select l, public.toneturn_result_kind(s, l) over the ids of engine/resultKind.ts
--     (PATH_LESSON_IDS, NON_CATALOGUE_IDS) — the only allowed difference: the client's `other` is `ear` here;
--   • tv-test-session-parity: select * from public.toneturn_test_of(x) for the malformed ids of tests/tvSessionIds.test.ts
--     (test-jazz-c-1, test-keys-x-1, test-keys-c-, test-keys-c-1a, tech-1, a 17-digit ts) → no rows;
--   • tv-log-row-accepted / tv-tech-step-row-accepted (live since 20261220000000): insert a `log:piece` and a `tech:k-maj-1`
--     row as the test user;
--   • tv-streak-log-merge: update toneturn_profiles set settings = settings - 'streakWeeklyLog' where id = '<uid>' → the
--     row still holds every entry; then push a copy with one new entry → the union;
--   • tv-teacher-start-rls: a bad area, a bad course, level 9, voice level 8, a non-enrolled teacher → each raises; as the
--     student (`set local role authenticated; set local request.jwt.claims = '{"sub":"<uid>"}'`) select own rows → rows;
--     as the teacher a direct select → no rows; insert as the student → permission denied;
--   • tv-set-week-validates: toneturn_class_set_week(<class>, 'Mars/Base', 1) and (…, 'UTC', 7) → raise;
--   • tv-left-no-reactivate, tv-share-history-reset-on-leave, tv-share-history-reset-on-class-delete, tv-floor-null-denies.

-- ---------------------------------------------------------------- 1. the kind table and the level-test id

create or replace function public.toneturn_progress_cutoff()
returns timestamptz language sql immutable set search_path = '' as $$ select timestamptz '2026-11-24 18:45:00+00' $$;
revoke all on function public.toneturn_progress_cutoff() from public, anon, authenticated;

-- toneturn_result_kind: the kind table, first match (TV §4.2). Immutable and internal. version 1
create or replace function public.toneturn_result_kind(p_session text, p_lesson text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_lesson in ('momentum-bonus', 'challenge-learned', 'unit-mastered', 'improv-vocab', 'xp-carry', 'test-xp') then 'reward'
    when p_lesson in ('technique-test', 'placement') then 'test'
    when p_session like 'piece-%' and p_lesson = 'log:piece' then 'repertoire'
    when p_session like 'log-%' or p_lesson like 'log:%' then 'self'
    when p_session like 'tech-%'
      or p_lesson in ('technique', 'technique-assign', 'checkpoint-tech', 'licks', 'transcribe', 'technique-custom', 'technique-songs', 'encore',
                      'repertoire-melody', 'repertoire-voicings', 'repertoire-comping')
      or p_lesson like 'tech:%' or p_lesson like 'vocal%' then 'technique'
    when p_lesson like 'improv-%' or p_session like 'improv:%' then 'improv'
    when p_lesson like 'rep-%' or p_lesson = 'chart-comp' or p_lesson like 'my-song-%' or p_session like 'comp-%' then 'repertoire'
    when p_lesson like 'game-%' or p_session like 'game:%' then 'games'
    -- the explicit Ear set and the fallback (minor 10): a lesson shipped without a migration still counts as Ear here
    else 'ear'
  end
$$;
revoke all on function public.toneturn_result_kind(text, text) from public, anon, authenticated;

-- toneturn_test_of: the level-test session id (A-PM-3 step 5), strict regex, never split_part.
create or replace function public.toneturn_test_of(p_session text)
returns table (course text, complete boolean) language sql immutable set search_path = '' as $$
  select m[1], m[2] = 'c'
  from (select pg_catalog.regexp_match(p_session, '^test-(keys|guitar|bass|drums|voice|ear)-(c|a)-\d{1,16}$') as m) x
  where m is not null
$$;
revoke all on function public.toneturn_test_of(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 2. the streak's results branch (owner 2026-12-01)

-- Streak: consecutive local days with a counted result (every kind but `reward`), a daily challenge, a freeze or a
-- repair, ending today or yesterday. The fallback for old clients; teachers and friends read the reported snapshot value.
create or replace function public.toneturn_streak(p_user uuid, p_tz text)
returns int language sql stable security definer set search_path = '' as $$
  with days as (
    select (r.completed_at at time zone p_tz)::date as d from public.toneturn_lesson_results r
    where r.user_id = p_user and public.toneturn_result_kind(r.session_id, r.lesson_id) <> 'reward'
    union
    select x.day from public.toneturn_daily_results x where x.user_id = p_user
    union
    select s.day from public.toneturn_streak_days s where s.user_id = p_user
  ),
  today as (select (now() at time zone p_tz)::date as t),
  anchored as (
    select d, row_number() over (order by d desc) as rn from (select distinct d from days) u
    where d <= (select t from today)
  )
  select coalesce((
    select count(*)::int from anchored a
    where a.d = (select max(d) from anchored) - (a.rn - 1)::int
      and (select max(d) from anchored) >= (select t from today) - 1
  ), 0);
$$;
revoke execute on function public.toneturn_streak(uuid, text) from public, anon, authenticated;

-- The same row rule for one day (duet streaks, gifts, nudges, reminders). SOCIAL S1 owns the final body.
create or replace function public.toneturn_practised_on(p_user uuid, p_day date, p_tz text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.toneturn_lesson_results r
                 where r.user_id = p_user and (r.completed_at at time zone p_tz)::date = p_day
                   and public.toneturn_result_kind(r.session_id, r.lesson_id) <> 'reward')
      or exists (select 1 from public.toneturn_daily_results x where x.user_id = p_user and x.day = p_day);
$$;
revoke execute on function public.toneturn_practised_on(uuid, date, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3. the settings union (round 23 R2)

-- The union of one jsonb array key of OLD and NEW: by `key_fn` fields, the later `at` wins, an equal `at` keeps OLD;
-- sorted by from, course, at (purchases, with no `at`, keep either identical copy by id).
create or replace function public.toneturn_union_log(p_old jsonb, p_new jsonb, p_keys text[])
returns jsonb language sql immutable set search_path = '' as $$
  with o as (select case when pg_catalog.jsonb_typeof(p_old) = 'array' then p_old else '[]'::jsonb end as a),
       n as (select case when pg_catalog.jsonb_typeof(p_new) = 'array' then p_new else '[]'::jsonb end as a),
       allx as (
         select e, 0 as side from o, pg_catalog.jsonb_array_elements(o.a) e
         union all
         select e, 1 as side from n, pg_catalog.jsonb_array_elements(n.a) e
       ),
       keyed as (
         select e, side, (select pg_catalog.string_agg(coalesce(e ->> k, ''), '|' order by i) from pg_catalog.unnest(p_keys) with ordinality u(k, i)) as k
         from allx
       ),
       best as (
         select distinct on (k) e from keyed
         order by k, coalesce(e ->> 'at', '') desc, side asc
       )
  select coalesce(pg_catalog.jsonb_agg(e order by coalesce(e ->> 'from', ''), coalesce(e ->> 'course', ''), coalesce(e ->> 'at', ''), coalesce(e ->> 'id', '')), '[]'::jsonb) from best
$$;
-- the trigger runs as the updating role (security invoker), so the pure helper stays callable by authenticated
revoke all on function public.toneturn_union_log(jsonb, jsonb, text[]) from public, anon;
grant execute on function public.toneturn_union_log(jsonb, jsonb, text[]) to authenticated;

create or replace function public.toneturn_profiles_settings_union()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  o jsonb := coalesce(old.settings, '{}'::jsonb);
  n jsonb := coalesce(new.settings, '{}'::jsonb);
begin
  -- an equal `at` keeps OLD (the client keeps the remote copy too); every entry becomes permanent
  if o ? 'streakWeeklyLog' or n ? 'streakWeeklyLog' then
    n := pg_catalog.jsonb_set(n, '{streakWeeklyLog}', public.toneturn_union_log(o -> 'streakWeeklyLog', n -> 'streakWeeklyLog', array['from']));
  end if;
  if o ? 'dailyMinutesLog' or n ? 'dailyMinutesLog' then
    n := pg_catalog.jsonb_set(n, '{dailyMinutesLog}', public.toneturn_union_log(o -> 'dailyMinutesLog', n -> 'dailyMinutesLog', array['from', 'course']));
  end if;
  if o ? 'weekStartLog' or n ? 'weekStartLog' then
    n := pg_catalog.jsonb_set(n, '{weekStartLog}', public.toneturn_union_log(o -> 'weekStartLog', n -> 'weekStartLog', array['from']));
  end if;
  if o ? 'purchases' or n ? 'purchases' then
    n := pg_catalog.jsonb_set(n, '{purchases}', public.toneturn_union_log(o -> 'purchases', n -> 'purchases', array['id']));
  end if;
  new.settings := n;
  return new;
end $$;
revoke all on function public.toneturn_profiles_settings_union() from public, anon, authenticated;
drop trigger if exists toneturn_profiles_settings_union on public.toneturn_profiles;
create trigger toneturn_profiles_settings_union before update on public.toneturn_profiles
  for each row when (new.settings is distinct from old.settings) execute function public.toneturn_profiles_settings_union();

-- ---------------------------------------------------------------- 4. floors and the read gate (Q5, Q6, R2, R4)

alter table public.toneturn_teacher_students add column if not exists share_history boolean not null default false;

-- The floor a teacher reads a student from. Precedence: no current membership → NULL (whatever share_history says);
-- share_history on and not membership-only → the cutoff date; else the student-local date of the earliest current
-- joined_at over the teacher's classes. The join day counts whole. Internal.
create or replace function public.toneturn_join_floor(p_teacher uuid, p_student uuid, p_membership_only boolean default false)
returns date language sql stable security definer set search_path = '' as $$
  with j as (
    select min(m.joined_at) as at from public.toneturn_class_members m join public.toneturn_classes c on c.id = m.class_id
    where c.teacher = p_teacher and m.user_id = p_student
  ),
  z as (select coalesce((select p.tz from public.toneturn_profiles p where p.id = p_student), 'UTC') as tz)
  select case
    when (select at from j) is null then null
    when not p_membership_only and coalesce((select e.share_history from public.toneturn_teacher_students e where e.teacher = p_teacher and e.student = p_student), false)
      then (public.toneturn_progress_cutoff() at time zone (select tz from z))::date
    else ((select at from j) at time zone (select tz from z))::date
  end
$$;
revoke all on function public.toneturn_join_floor(uuid, uuid, boolean) from public, anon, authenticated;

-- R2: the student-local date of joined_at in THAT class (NULL when not a member); never share_history. Internal.
create or replace function public.toneturn_class_floor(p_class uuid, p_student uuid)
returns date language sql stable security definer set search_path = '' as $$
  select (m.joined_at at time zone coalesce((select p.tz from public.toneturn_profiles p where p.id = p_student), 'UTC'))::date
  from public.toneturn_class_members m where m.class_id = p_class and m.user_id = p_student
$$;
revoke all on function public.toneturn_class_floor(uuid, uuid) from public, anon, authenticated;

-- All of: a teacher_students row with status <> 'left'; a current membership in one of the teacher's classes; a
-- non-NULL floor. The 2-argument form serves the anon digest (auth.uid() is NULL there). Internal.
create or replace function public.toneturn_teacher_can_read2(p_teacher uuid, p_student uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_teacher is not null and p_student is not null
     and exists (select 1 from public.toneturn_teacher_students e where e.teacher = p_teacher and e.student = p_student and e.status <> 'left')
     and exists (select 1 from public.toneturn_class_members m join public.toneturn_classes c on c.id = m.class_id where c.teacher = p_teacher and m.user_id = p_student)
     and public.toneturn_join_floor(p_teacher, p_student) is not null
$$;
revoke all on function public.toneturn_teacher_can_read2(uuid, uuid) from public, anon, authenticated;

create or replace function public.toneturn_teacher_can_read(p_student uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.toneturn_teacher_can_read2((select auth.uid()), p_student)
$$;
revoke all on function public.toneturn_teacher_can_read(uuid) from public, anon;
grant execute on function public.toneturn_teacher_can_read(uuid) to authenticated;

-- Q5: the student shares pre-join history with one teacher (updates only (p_teacher, auth.uid()); a no-op without a row).
create or replace function public.toneturn_share_history(p_teacher uuid, p_on boolean)
returns void language sql security definer set search_path = '' as $$
  update public.toneturn_teacher_students set share_history = coalesce(p_on, false), updated_at = now()
  where teacher = p_teacher and student = (select auth.uid()) and status <> 'left'
$$;
revoke execute on function public.toneturn_share_history(uuid, boolean) from public, anon;
grant execute on function public.toneturn_share_history(uuid, boolean) to authenticated;

-- Leaving the teacher's last class sets `left` and resets share_history.
create or replace function public.toneturn_enroll_on_leave()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  t uuid;
begin
  select c.teacher into t from public.toneturn_classes c where c.id = old.class_id;
  if t is null then return null; end if;
  if not exists (select 1 from public.toneturn_class_members m join public.toneturn_classes c on c.id = m.class_id
                 where c.teacher = t and m.user_id = old.user_id) then
    update public.toneturn_teacher_students set status = 'left', share_history = false, updated_at = now() where teacher = t and student = old.user_id;
  end if;
  return null;
end $$;

-- A class deleted: its members with no other class of the teacher leave, and share_history resets (R4).
create or replace function public.toneturn_enroll_on_class_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.toneturn_teacher_students e set status = 'left', share_history = false, updated_at = now()
  where e.teacher = old.teacher
    and e.student in (select m.user_id from public.toneturn_class_members m where m.class_id = old.id)
    and not exists (select 1 from public.toneturn_class_members m join public.toneturn_classes c on c.id = m.class_id
                    where c.teacher = old.teacher and c.id <> old.id and m.user_id = e.student);
  return old;
end $$;

-- Q6: no change to a `left` row (only enroll_on_join sets it back to active); never writes share_history.
create or replace function public.toneturn_teacher_set_student(p_student uuid, p_dow int default null, p_note text default null, p_status text default null, p_clear_dow boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if exists (select 1 from public.toneturn_teacher_students e where e.teacher = me and e.student = p_student and e.status = 'left') then
    raise exception 'student left';
  end if;
  update public.toneturn_teacher_students e set
    lesson_dow = case when p_clear_dow then null when p_dow between 0 and 6 then p_dow else e.lesson_dow end,
    private_note = case when p_note is null then e.private_note else nullif(left(btrim(p_note), 2000), '') end,
    status = case when p_status in ('active', 'paused') then p_status else e.status end,
    updated_at = now()
  where e.teacher = me and e.student = p_student;
  if not found then raise exception 'not your student'; end if;
end $$;
revoke execute on function public.toneturn_teacher_set_student(uuid, int, text, text, boolean) from public, anon;
grant execute on function public.toneturn_teacher_set_student(uuid, int, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------- 5. the class week (R6)

alter table public.toneturn_classes add column if not exists week_tz text not null default 'UTC';
alter table public.toneturn_classes add column if not exists week_start smallint not null default 1;
alter table public.toneturn_classes drop constraint if exists toneturn_classes_week_start_check;
alter table public.toneturn_classes add constraint toneturn_classes_week_start_check check (week_start between 0 and 6);

create or replace function public.toneturn_class_set_week(p_class uuid, p_tz text, p_week_start int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_tz is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = p_tz) then raise exception 'bad time zone'; end if;
  if p_week_start is null or p_week_start not between 0 and 6 then raise exception 'bad week start'; end if;
  update public.toneturn_classes set week_tz = p_tz, week_start = p_week_start where id = p_class and teacher = (select auth.uid());
  if not found then raise exception 'not your class'; end if;
end $$;
revoke execute on function public.toneturn_class_set_week(uuid, text, int) from public, anon;
grant execute on function public.toneturn_class_set_week(uuid, text, int) to authenticated;

-- ---------------------------------------------------------------- 6. the teacher's placed starts (M8)

create table if not exists public.toneturn_teacher_starts (
  teacher uuid not null references auth.users (id) on delete cascade,
  student uuid not null references auth.users (id) on delete cascade,
  course text not null check (course in ('keys', 'guitar', 'bass', 'drums', 'voice', 'ear')),
  area text not null check (char_length(area) <= 24),
  level smallint not null check (level between 0 and 8),
  at timestamptz not null,
  primary key (teacher, student, course, area)
);
alter table public.toneturn_teacher_starts enable row level security;
revoke all on public.toneturn_teacher_starts from public, anon, authenticated;
grant select on public.toneturn_teacher_starts to authenticated;
drop policy if exists toneturn_teacher_starts_own on public.toneturn_teacher_starts;
-- the policy calls no function (can_read2 is internal; granting it would let anyone probe who teaches whom)
create policy toneturn_teacher_starts_own on public.toneturn_teacher_starts for select to authenticated using (student = (select auth.uid()));

-- The course's axis ids (the fixed list the RPC accepts). MUST equal PM's axisLabel keys per course
-- (guard tv-teacher-start-axes; verify at the dry run): keys / guitar / bass from engine/dailyAllocation.ts ORDER plus
-- SM §A.1's areas, Ear from engine/earLevel.ts EAR_AREAS, drums and voice from SM §A.1. Internal.
create or replace function public.toneturn_course_axes(p_course text)
returns text[] language sql immutable set search_path = '' as $$
  select case p_course
    when 'keys' then array['technique', 'tone', 'time', 'harmony', 'comping', 'solo-piano', 'improv', 'byear', 'reading', 'repertoire']
    when 'guitar' then array['technique', 'time', 'harmony', 'rhythm', 'comping', 'chord-melody', 'improv', 'byear', 'reading', 'repertoire']
    when 'bass' then array['technique', 'groove', 'lines', 'improv', 'byear', 'reading']
    when 'drums' then array['rudiments', 'coordination', 'grooves', 'fills', 'byear', 'reading']
    when 'voice' then array['pitch', 'time', 'range', 'harmony', 'reading', 'improv']
    when 'ear' then array['harmony', 'improv', 'melody', 'reading', 'rhythm', 'theory']
    else array[]::text[]
  end
$$;
revoke all on function public.toneturn_course_axes(text) from public, anon, authenticated;

create or replace function public.toneturn_teacher_set_start(p_student uuid, p_course text, p_area text, p_level int)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  t timestamptz := pg_catalog.date_trunc('milliseconds', now());
begin
  if me is null then raise exception 'sign in first'; end if;
  if not public.toneturn_teacher_can_read2(me, p_student) then raise exception 'not your student'; end if;
  if p_course is null or p_course not in ('keys', 'guitar', 'bass', 'drums', 'voice', 'ear') then raise exception 'bad course'; end if;
  if p_area is null or not (p_area = any (public.toneturn_course_axes(p_course))) then raise exception 'bad area'; end if;
  if p_level is null or p_level not between 0 and (case when p_course = 'voice' then 7 else 8 end) then raise exception 'bad level'; end if;
  insert into public.toneturn_teacher_starts (teacher, student, course, area, level, at)
  values (me, p_student, p_course, p_area, p_level, t)
  on conflict (teacher, student, course, area) do update set level = excluded.level, at = excluded.at;
  return t;
end $$;
revoke execute on function public.toneturn_teacher_set_start(uuid, text, text, int) from public, anon;
grant execute on function public.toneturn_teacher_set_start(uuid, text, text, int) to authenticated;

-- ---------------------------------------------------------------- 7. search_path = '' (live: public)

-- The drill-item functions, the same bodies with every table name qualified (pg_catalog is always searched). The
-- snapshot / median functions get theirs when §4.4 replaces them (pass 3); an ALTER alone would break their
-- unqualified bodies at run time.
create or replace function public.toneturn_drill_items_put(p_epoch text, p_items jsonb)
returns table (item_id text, updated_at timestamptz) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_epoch is null or length(p_epoch) > 40 then raise exception 'bad epoch'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 300 then raise exception 'too many items'; end if;
  delete from public.toneturn_drill_items d where d.user_id = auth.uid() and d.epoch < p_epoch;
  if (select count(*) from public.toneturn_drill_items d where d.user_id = auth.uid() and d.epoch = p_epoch) > 5000 then raise exception 'too many rows'; end if;
  return query
    with x as (
      select distinct on (e ->> 'id') e ->> 'id' as id, e -> 'state' as st, nullif(e ->> 'base', '')::timestamptz as base
      from jsonb_array_elements(p_items) as e
      where jsonb_typeof(e -> 'state') = 'object'
        and length(coalesce(e ->> 'id', '')) between 1 and 200
        and pg_column_size(e -> 'state') <= 32768
    ), up as (
      insert into public.toneturn_drill_items as t (user_id, item_id, epoch, state, updated_at)
      select auth.uid(), x.id, p_epoch, x.st, clock_timestamp() from x
      on conflict (user_id, item_id) do update set epoch = excluded.epoch, state = excluded.state, updated_at = excluded.updated_at
        where t.epoch < excluded.epoch
           or (t.epoch = excluded.epoch
               and t.updated_at <= coalesce((select x2.base from x as x2 where x2.id = t.item_id), '-infinity'::timestamptz))
      returning t.item_id, t.updated_at
    )
    select up.item_id, up.updated_at from up;
end $$;

create or replace function public.toneturn_drill_items_get(p_epoch text, p_since timestamptz, p_after text default null, p_limit int default 500)
returns table (item_id text, state jsonb, updated_at timestamptz) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  return query
    select d.item_id, d.state, d.updated_at from public.toneturn_drill_items d
    where d.user_id = auth.uid() and d.epoch = p_epoch
      and (p_since is null
           or d.updated_at > p_since
           or (p_after is not null and d.updated_at = p_since and d.item_id > p_after))
    order by d.updated_at, d.item_id
    limit greatest(1, least(coalesce(p_limit, 500), 1000));
end $$;
revoke all on function public.toneturn_drill_items_put(text, jsonb) from public, anon;
revoke all on function public.toneturn_drill_items_get(text, timestamptz, text, int) from public, anon;
grant execute on function public.toneturn_drill_items_put(text, jsonb) to authenticated;
grant execute on function public.toneturn_drill_items_get(text, timestamptz, text, int) to authenticated;

-- ---------------------------------------------------------------- 8. phase-0 tables, empty (RLS on, no grants)

create table if not exists public.toneturn_board_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  min jsonb not null default '{}'::jsonb,
  path text,
  practised boolean not null default false,
  freeze_at timestamptz,
  primary key (user_id, day)
);
alter table public.toneturn_board_days enable row level security;
revoke all on public.toneturn_board_days from public, anon, authenticated;

create table if not exists public.toneturn_item_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  course text not null check (course in ('keys', 'guitar', 'bass', 'drums', 'voice', 'ear', 'lick')),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 32768),
  updated_at timestamptz not null default now(),
  primary key (user_id, day, course)
);
alter table public.toneturn_item_days enable row level security;
revoke all on public.toneturn_item_days from public, anon, authenticated;

create table if not exists public.toneturn_snapshot_bulk_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  dev text not null check (char_length(dev) <= 64),
  day date not null default current_date,
  fn text not null check (fn in ('day', 'item')),
  calls int not null default 0,
  primary key (user_id, dev, day, fn)
);
alter table public.toneturn_snapshot_bulk_log enable row level security;
revoke all on public.toneturn_snapshot_bulk_log from public, anon, authenticated;
