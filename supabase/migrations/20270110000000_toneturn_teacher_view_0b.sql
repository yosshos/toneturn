-- SPEC-TEACHER-VIEW v32.5 §4.3, phase 0, second file (the privacy floors on every teacher reader). NOT APPLIED —
-- dry-run first (memory owner-blanket-ok): begin; \i this file; \i tests/sql/teacherView0.sql; rollback;
--
-- ORDER: after `20270102000000_toneturn_teacher_view_0.sql` (the floors, can_read, the kind table) and SOCIAL S1
-- `20270103000000` (its stand-ins for `toneturn_shown_streak` and the 5-argument `toneturn_week_measure`). Safe to
-- re-run (create or replace / drop-if-exists only for the changed return types).
--
-- IN THIS FILE:
--   1. `toneturn_part_of_day` (05–12 morning, 12–17 afternoon, 17–22 evening, 22–05 night; Q2) and
--      `toneturn_measured_minutes(p_user, p_from, p_to, p_tz [, p_created_by])` (§4.2): per (day, kind) the measured
--      minutes, unknown-duration rows, self-reported minutes and the practice day. Rows: the history window
--      [created_at − 90 d, created_at + 5 min], durations < 5 s unknown, ≤ 3 h a row; reward / self / test never
--      measured; games only from the device side. Device side: until the §4.4 `dev` units ship, only the old clients'
--      snapshot `minutes` (`legacyMin`) and `practised` exist, so every day takes the DAY-TOTAL path
--      (T = max(Σ snapshot, Σ rows), split by the side that gave the max), and Σ > 8 h scales down;
--   2. the 5-argument `toneturn_week_measure` gets its real 'minutes' (Σ measured minutes, created_at ≤ week end + 1 day)
--      — D4: the board no longer shows answered items ÷ 3. 'days' and 'clean' keep SOCIAL's stand-in rules (the frozen
--      `toneturn_board_days` copy is written by the §4.4 put, not shipped);
--   3. `toneturn_class_snapshots` (P1, P6): can_read per student, day ≥ floor, `dev` / `seq` / `srvAt` never served;
--   4. `toneturn_class_detail` (P3, P4, D6): submissions only of readable students after their floor, `created_at` as
--      the student-local day string, `part` added, every `minutes` dropped; students gain `joined_at` (a date);
--   5. `toneturn_my_classes` (V1, P4, N9): named exceptions null; the friend floor (week XP in the student's own week,
--      total XP, the reported streak, game bests, country, avatar, photo by privacy); the league from this UTC week's
--      `toneturn_leagues` row only; `course_levels` as a ≤ 512-byte projection (l, u, top two areas {l, i}), whatever
--      shareStats says (owner R1); `done` floored; the floored practice fields `days_14`, `practice_28` (per
--      day {d, p: practised, m: measured min} over 28 days, for the overview's window and strip), `minutes_7`, `self_minutes_7`, `last_practice_day`, `last_practice_part`; and the row inputs the overview needs:
--      `status`, `lesson_dow`, `joined_at`, `floor_day`, `waiting`, `due_soon`, `synced_24h`, `stuck_item`,
--      `closed_7`, `closed_28`. All only for can_read students (others: id and name only);
--   6. `toneturn_class_vocal` floored (can_read, rows from the floor, the per-teacher name);
--   7. `toneturn_class_comment` gated by can_read;
--   8. `toneturn_class_median` from each classmate's `class_floor` (never share_history), search_path '' on it and on
--      `class_median_on`, `class_set_median`, the legacy `snapshot_put` (same behaviour, qualified bodies).
--
-- NOT IN THIS FILE (stated; see the report of this pass):
--   • `toneturn_snapshot_project` with consent gates — the seed tables `toneturn_teacher_fields` / `toneturn_teacher_gates`
--     are generated from the client's TEACHER_FIELDS, which does not exist yet. Until then (3) strips device fields only;
--   • the new `snapshot_put(p_dev, …)` overload, `put_many`, the legacy-put merge into units and the v1-row conversion,
--     `item_day_put(_many)`, the real `toneturn_shown_streak` — all need the §4.4 `dev` / unit format;
--   • the parent digest rebuild — the owner turned the parent link OFF on 2026-12-01 (20261230000001 safety floor);
--     rebuilding it here would contradict that later decision.

-- ---------------------------------------------------------------- 1. part of day, measured minutes

create or replace function public.toneturn_part_of_day(p_at timestamptz, p_tz text)
returns text language sql stable set search_path = '' as $$
  select case when h >= 5 and h < 12 then 'morning' when h >= 12 and h < 17 then 'afternoon'
              when h >= 17 and h < 22 then 'evening' else 'night' end
  from (select extract(hour from p_at at time zone coalesce(nullif(p_tz, ''), 'UTC'))::int as h) x
$$;
revoke all on function public.toneturn_part_of_day(timestamptz, text) from public, anon, authenticated;

create or replace function public.toneturn_measured_minutes(p_user uuid, p_from date, p_to date, p_tz text, p_created_by timestamptz default null)
returns table (day date, kind text, minutes numeric, unknown_rows int, self_minutes numeric, practised boolean)
language sql stable security definer set search_path = '' as $$
  with z as (select coalesce(nullif(p_tz, ''), 'UTC') as tz),
  r as (
    select (x.completed_at at time zone (select tz from z))::date as d,
           public.toneturn_result_kind(x.session_id, x.lesson_id) as k,
           x.duration_ms as ms
    from public.toneturn_lesson_results x
    where x.user_id = p_user
      and x.completed_at >= (p_from::timestamp at time zone (select tz from z))
      and x.completed_at < ((p_to + 1)::timestamp at time zone (select tz from z))
      and x.completed_at >= x.created_at - interval '90 days'
      and x.completed_at <= x.created_at + interval '5 minutes'
      and (p_created_by is null or x.created_at <= p_created_by)
  ),
  snaps as (
    select s.day as d, s.data from public.toneturn_progress_snapshots s
    where s.user_id = p_user and s.day between p_from and p_to
      and (p_created_by is null or s.updated_at <= p_created_by)
  ),
  res as (
    select r.d, r.k,
           coalesce(sum(least(r.ms, 10800000) / 60000.0) filter (where r.ms >= 5000), 0) as m,
           (count(*) filter (where r.ms is null or r.ms < 5000))::int as unk
    from r where r.k not in ('reward', 'self', 'test', 'games')
    group by r.d, r.k
  ),
  snap as (
    select sn.d, e.key as k, least(greatest((e.value #>> '{}')::numeric, 0), 480) as m
    from snaps sn, jsonb_each(case when jsonb_typeof(sn.data -> 'minutes') = 'object' then sn.data -> 'minutes' else '{}'::jsonb end) e
    where e.key in ('technique', 'improv', 'repertoire', 'ear', 'other', 'games') and jsonb_typeof(e.value) = 'number'
  ),
  tot as (
    select u.d, coalesce(sum(u.m) filter (where u.src = 'res'), 0) as rt, coalesce(sum(u.m) filter (where u.src = 'snap'), 0) as st
    from (select res.d, res.m, 'res' as src from res union all select snap.d, snap.m, 'snap' from snap) u group by u.d
  ),
  pick as (
    select res.d, res.k, res.m from res join tot on tot.d = res.d where tot.rt >= tot.st
    union all
    select snap.d, snap.k, snap.m from snap join tot on tot.d = snap.d where tot.st > tot.rt
  ),
  scaled as (select p.d, p.k, p.m * least(1, 480 / nullif(sum(p.m) over (partition by p.d), 0)) as m from pick p),
  kinds as (
    select coalesce(s.d, u.d) as d, coalesce(s.k, u.k) as k, coalesce(s.m, 0) as m, coalesce(u.unk, 0) as unk
    from scaled s full join (select res.d, res.k, res.unk from res where res.unk > 0) u on u.d = s.d and u.k = s.k
    where coalesce(s.m, 0) > 0 or coalesce(u.unk, 0) > 0
  ),
  days as (select r.d from r union select sn.d from snaps sn),
  dayinfo as (
    select dd.d,
      coalesce((select sum(least(r.ms, 10800000) / 60000.0) from r where r.d = dd.d and r.k = 'self' and r.ms >= 5000), 0) as selfm,
      exists (select 1 from r where r.d = dd.d and r.k not in ('reward', 'self', 'games', 'test'))
        or exists (select 1 from snaps sn where sn.d = dd.d and sn.data -> 'practised' = 'true'::jsonb) as pr
    from days dd
  )
  select di.d, k.k, round(coalesce(k.m, 0), 1), coalesce(k.unk, 0), round(di.selfm, 1), di.pr
  from dayinfo di left join kinds k on k.d = di.d
$$;
revoke all on function public.toneturn_measured_minutes(uuid, date, date, text, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------- 2. the board's minutes (D4)

create or replace function public.toneturn_week_measure(p_user uuid, p_from date, p_to date, p_metric text, p_tz text)
returns int language sql stable security definer set search_path = '' as $$
  with z as (select coalesce(nullif(p_tz, ''), 'UTC') as tz),
  r as (
    select x.first_try, x.completed_at, x.created_at, public.toneturn_result_kind(x.session_id, x.lesson_id) as k
    from public.toneturn_lesson_results x
    where x.user_id = p_user
      and x.completed_at >= (p_from::timestamp at time zone (select tz from z))
      and x.completed_at < ((p_to + 1)::timestamp at time zone (select tz from z))
  )
  select coalesce(case p_metric
    when 'days' then (select count(distinct (r.completed_at at time zone (select tz from z))::date) from r
                      where r.k not in ('reward', 'self', 'test', 'games')
                        and r.created_at < ((p_to + 2)::timestamp at time zone (select tz from z)))
    when 'clean' then (select sum(r.first_try) from r where r.k in ('technique', 'improv', 'repertoire', 'ear', 'other'))
    else (select floor(sum(m.minutes)) from public.toneturn_measured_minutes(p_user, p_from, p_to, (select tz from z),
                                                  ((p_to + 2)::timestamp at time zone (select tz from z))) m) end, 0)::int
$$;
revoke all on function public.toneturn_week_measure(uuid, date, date, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- shared: the student's zone, the device-free snapshot

create or replace function public.toneturn_tz_of(p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select nullif(p.tz, '') from public.toneturn_profiles p where p.id = p_user), 'UTC')
$$;
revoke all on function public.toneturn_tz_of(uuid) from public, anon, authenticated;

-- P6: what a teacher may see of a stored day row until snapshot_project ships — every device field removed.
create or replace function public.toneturn_snapshot_strip(p_data jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(p_data, '{}'::jsonb) - 'dev' - 'seq' - 'srvAt' - 'devId' - 'note'
$$;
revoke all on function public.toneturn_snapshot_strip(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3. class_snapshots (P1, P6)

create or replace function public.toneturn_class_snapshots(p_class uuid, p_from date)
returns table (user_id uuid, day date, data jsonb) language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.toneturn_classes c where c.id = p_class and c.teacher = me) then raise exception 'not your class'; end if;
  return query
    select s.user_id, s.day, public.toneturn_snapshot_strip(s.data)
    from public.toneturn_progress_snapshots s
    join public.toneturn_class_members m on m.user_id = s.user_id and m.class_id = p_class
    where public.toneturn_teacher_can_read2(me, s.user_id)
      and s.day >= greatest(p_from, current_date - 400)
      and s.day >= coalesce(public.toneturn_join_floor(me, s.user_id), 'infinity'::date)
    order by s.user_id, s.day;
end $$;
revoke execute on function public.toneturn_class_snapshots(uuid, date) from public, anon;
grant execute on function public.toneturn_class_snapshots(uuid, date) to authenticated;

-- ---------------------------------------------------------------- 4. class_detail (P3, P4, D6)

create or replace function public.toneturn_class_detail(p_class uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.toneturn_classes c where c.id = p_class and c.teacher = me) then raise exception 'not your class'; end if;
  return jsonb_build_object(
    'assignments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'kind', a.kind, 'lesson_id', a.lesson_id, 'ref', a.ref, 'due_on', a.due_on, 'strictness', a.strictness,
        'target_bpm', a.target_bpm, 'note', a.note, 'created_at', a.created_at, 'updated_at', a.updated_at,
        'archived_at', a.archived_at, 'student_id', a.student_id,
        'submissions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', s.id, 'user_id', s.user_id, 'name', public.toneturn_student_name(me, s.user_id),
            'created_at', to_char((s.created_at at time zone public.toneturn_tz_of(s.user_id))::date, 'YYYY-MM-DD'),
            'part', public.toneturn_part_of_day(s.created_at, public.toneturn_tz_of(s.user_id)),
            'score', s.score, 'metrics', s.metrics, 'comment', s.comment, 'mark', s.mark
          ) order by s.created_at desc)
          from public.toneturn_class_submissions s
          where s.assignment_id = a.id
            and public.toneturn_teacher_can_read2(me, s.user_id)
            and (s.created_at at time zone public.toneturn_tz_of(s.user_id))::date
                >= coalesce(public.toneturn_join_floor(me, s.user_id), 'infinity'::date)), '[]'::jsonb)
      ) order by a.created_at desc)
      from public.toneturn_class_assignments a where a.class_id = p_class), '[]'::jsonb),
    'students', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', m.user_id, 'name', public.toneturn_student_name(me, m.user_id),
        'lesson_dow', e.lesson_dow, 'status', coalesce(e.status, 'active'), 'private_note', e.private_note,
        'young', (p.birth_year is null or public.toneturn_is_young(m.user_id)),
        'joined_at', to_char((m.joined_at at time zone public.toneturn_tz_of(m.user_id))::date, 'YYYY-MM-DD')
      ) order by public.toneturn_student_name(me, m.user_id))
      from public.toneturn_class_members m
      left join public.toneturn_teacher_students e on e.teacher = me and e.student = m.user_id
      left join public.toneturn_profiles p on p.id = m.user_id
      where m.class_id = p_class), '[]'::jsonb)
  );
end $$;
revoke all on function public.toneturn_class_detail(uuid) from public, anon;
grant execute on function public.toneturn_class_detail(uuid) to authenticated;

-- ---------------------------------------------------------------- 5. my_classes (V1, P4, N9, practice fields)

-- The teacher's ≤ 512-byte view of `course_levels` v2: per course `l`, `u` and the top two areas {l, i}; any non-v2
-- value (a pp–ff string, a number) is dropped, so the client never shows a retired mark. Internal.
create or replace function public.toneturn_cl_teacher(p_cl jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.key, jsonb_strip_nulls(jsonb_build_object(
      'l', case when jsonb_typeof(c.value -> 'l') = 'number' then c.value -> 'l' end,
      'u', case when jsonb_typeof(c.value -> 'u') = 'string' then c.value -> 'u' end,
      'a', coalesce((
        select jsonb_object_agg(t.key, jsonb_strip_nulls(jsonb_build_object('l', t.value -> 'l', 'i', t.value -> 'i')))
        from (
          select a.key, a.value from jsonb_each(case when jsonb_typeof(c.value -> 'a') = 'object' then c.value -> 'a' else '{}'::jsonb end) a
          where jsonb_typeof(a.value) = 'object'
          order by case when jsonb_typeof(a.value -> 'l') = 'number' then (a.value ->> 'l')::numeric else -1 end desc,
                   case when jsonb_typeof(a.value -> 'i') = 'number' then (a.value ->> 'i')::numeric else -1 end desc, a.key
          limit 2) t), '{}'::jsonb)))), '{}'::jsonb)
  from jsonb_each(case when jsonb_typeof(p_cl) = 'object' then p_cl else '{}'::jsonb end) c
  where jsonb_typeof(c.value) = 'object'
$$;
revoke all on function public.toneturn_cl_teacher(jsonb) from public, anon, authenticated;

-- The closed-item total of a stored day row (Σ status.*.closed). Internal.
create or replace function public.toneturn_snap_closed(p_data jsonb)
returns int language sql immutable set search_path = '' as $$
  select coalesce(sum(case when jsonb_typeof(v.value -> 'closed') = 'number' then (v.value ->> 'closed')::int else 0 end), 0)::int
  from jsonb_each(case when jsonb_typeof(p_data -> 'status') = 'object' then p_data -> 'status' else '{}'::jsonb end) v
  where jsonb_typeof(v.value) = 'object'
$$;
revoke all on function public.toneturn_snap_closed(jsonb) from public, anon, authenticated;

-- One readable student's overview row for teacher p_teacher in class p_class (internal).
create or replace function public.toneturn_teacher_row(p_teacher uuid, p_class uuid, p_student uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  tz text := public.toneturn_tz_of(p_student);
  today date := (now() at time zone public.toneturn_tz_of(p_student))::date;
  fl date := public.toneturn_join_floor(p_teacher, p_student);
  p record;
  e record;
  mm record;
  last_day date;
  last_part text;
  snap_now jsonb;
  c_now int;
begin
  if not public.toneturn_teacher_can_read2(p_teacher, p_student) or fl is null then
    return jsonb_build_object('user_id', p_student, 'name', public.toneturn_student_name(p_teacher, p_student), 'readable', false);
  end if;
  select * into p from public.toneturn_profiles x where x.id = p_student;
  select * into e from public.toneturn_teacher_students x where x.teacher = p_teacher and x.student = p_student;
  -- one row per day (measured_minutes repeats the day fields on each kind row)
  select
    count(*) filter (where t.pr and t.day >= today - 13) as d14,
    coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('d', to_char(t.day, 'YYYY-MM-DD'), 'p', case when t.pr then 1 end,
                                                            'm', case when t.m > 0 then round(t.m) end)) order by t.day)
             filter (where t.day >= today - 27 and (t.pr or t.m > 0)), '[]'::jsonb) as days28,
    coalesce(sum(t.m) filter (where t.day >= today - 6), 0) as m7,
    coalesce(sum(t.sm) filter (where t.day >= today - 6), 0) as sm7,
    max(t.day) filter (where t.pr) as lastd
  into mm
  from (select m.day, bool_or(m.practised) as pr, coalesce(sum(m.minutes), 0) as m, max(m.self_minutes) as sm
        from public.toneturn_measured_minutes(p_student, greatest(fl, today - 120), today, tz) m group by m.day) t;
  last_day := mm.lastd;
  if last_day is not null then
    select public.toneturn_part_of_day(x.completed_at, tz) into last_part from public.toneturn_lesson_results x
    where x.user_id = p_student and (x.completed_at at time zone tz)::date = last_day
      and public.toneturn_result_kind(x.session_id, x.lesson_id) not in ('reward', 'self', 'games', 'test')
    order by x.completed_at desc limit 1;
  end if;
  select s.data into snap_now from public.toneturn_progress_snapshots s
    where s.user_id = p_student and s.day >= fl and s.day >= today - 13 order by s.day desc limit 1;
  c_now := public.toneturn_snap_closed(snap_now);
  return jsonb_build_object(
    'user_id', p_student,
    'name', public.toneturn_student_name(p_teacher, p_student),
    'readable', true,
    -- named exceptions (§4.1): never served
    'rating', null, 'rating_provisional', null, 'lessons_done', null, 'skills', null, 'last_active', null,
    -- the friend floor and the owner's exception (R1: whatever shareStats says)
    'week_xp', public.toneturn_week_xp_own(p_student),
    'total_xp', coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = p_student), 0),
    'streak', (select s.cur from public.toneturn_shown_streak(p_student) s),
    'league', (select l.tier from public.toneturn_leagues l where l.user_id = p_student and l.week = date_trunc('week', now() at time zone 'utc')::date),
    'best_melody', (select g.best from public.toneturn_game_bests g where g.user_id = p_student and g.kind = 'melody'),
    'best_rhythm', (select g.best from public.toneturn_game_bests g where g.user_id = p_student and g.kind = 'rhythm'),
    'country', p.country, 'avatar_icon', p.avatar_icon, 'avatar_color', p.avatar_color,
    'has_photo', coalesce(p.avatar_photo, false) and not coalesce(p.photo_held, false)
                 and public.toneturn_privacy(p_student, 'photo') in ('friends', 'everyone'),
    'course_levels', public.toneturn_cl_teacher(p.course_levels),
    -- enrolment
    'status', coalesce(e.status, 'active'), 'lesson_dow', e.lesson_dow,
    'joined_at', (select to_char((min(m.joined_at) at time zone tz)::date, 'YYYY-MM-DD') from public.toneturn_class_members m where m.class_id = p_class and m.user_id = p_student),
    'floor_day', to_char(fl, 'YYYY-MM-DD'),
    -- practice, floored (§4.2 practice days, measured minutes; times only as part of day)
    'days_14', coalesce(mm.d14, 0),
    'practice_28', mm.days28,
    'minutes_7', round(coalesce(mm.m7, 0)),
    'self_minutes_7', round(coalesce(mm.sm7, 0)),
    'last_practice_day', to_char(last_day, 'YYYY-MM-DD'),
    'last_practice_part', last_part,
    -- the overview's order and status inputs
    'waiting', (select count(*) from public.toneturn_class_submissions s join public.toneturn_class_assignments a on a.id = s.assignment_id
                where a.class_id = p_class and s.user_id = p_student and s.mark is null and s.comment is null
                  and (s.created_at at time zone tz)::date >= fl),
    'due_soon', (select count(*) from public.toneturn_class_assignments a
                 where a.class_id = p_class and a.archived_at is null and a.kind <> 'focus'
                   and (a.student_id is null or a.student_id = p_student)
                   and a.due_on is not null and a.due_on <= today + 1 and a.due_on >= today
                   and not exists (select 1 from public.toneturn_lesson_results x where x.user_id = p_student and x.lesson_id = a.lesson_id and x.completed_at >= a.created_at)
                   and not exists (select 1 from public.toneturn_class_submissions s where s.assignment_id = a.id and s.user_id = p_student)),
    'synced_24h', exists (select 1 from public.toneturn_lesson_results x where x.user_id = p_student and x.created_at >= now() - interval '24 hours')
               or exists (select 1 from public.toneturn_progress_snapshots s where s.user_id = p_student and s.updated_at >= now() - interval '24 hours'),
    'stuck_item', case when jsonb_typeof(snap_now -> 'stuck') = 'array' then snap_now -> 'stuck' -> 0 ->> 'id' end,
    'closed_7', greatest(0, c_now - coalesce((select public.toneturn_snap_closed(s.data) from public.toneturn_progress_snapshots s
                 where s.user_id = p_student and s.day >= fl and s.day <= today - 7 order by s.day desc limit 1), c_now)),
    'closed_28', greatest(0, c_now - coalesce((select public.toneturn_snap_closed(s.data) from public.toneturn_progress_snapshots s
                 where s.user_id = p_student and s.day >= fl and s.day <= today - 28 order by s.day desc limit 1), c_now))
  );
end $$;
revoke all on function public.toneturn_teacher_row(uuid, uuid, uuid) from public, anon, authenticated;

create or replace function public.toneturn_my_classes()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  return jsonb_build_object(
    'teaching', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'code', c.code, 'name', c.name, 'kind', c.kind, 'code_expires_at', c.code_expires_at,
        'week_tz', c.week_tz, 'week_start', c.week_start,
        'assignments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', a.id, 'lesson_id', a.lesson_id, 'due_on', a.due_on, 'created_at', a.created_at, 'student_id', a.student_id,
            'done', (select count(*) from public.toneturn_class_members m
                     where m.class_id = c.id and (a.student_id is null or a.student_id = m.user_id)
                       and public.toneturn_teacher_can_read2(me, m.user_id)
                       and exists (select 1 from public.toneturn_lesson_results x
                         where x.user_id = m.user_id and x.lesson_id = a.lesson_id and x.completed_at >= a.created_at
                           and (x.completed_at at time zone public.toneturn_tz_of(m.user_id))::date
                               >= coalesce(public.toneturn_join_floor(me, m.user_id), 'infinity'::date)))
          ) order by a.created_at desc)
          from public.toneturn_class_assignments a where a.class_id = c.id and a.archived_at is null), '[]'::jsonb),
        'students', coalesce((
          select jsonb_agg(public.toneturn_teacher_row(me, c.id, m.user_id) order by public.toneturn_student_name(me, m.user_id))
          from public.toneturn_class_members m
          where m.class_id = c.id), '[]'::jsonb)
      ) order by c.created_at)
      from public.toneturn_classes c where c.teacher = me), '[]'::jsonb),
    'member_of', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'kind', c.kind,
        'teacher', coalesce(nullif(tp.display_name, ''), 'Teacher'),
        'assignments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', a.id, 'lesson_id', a.lesson_id, 'due_on', a.due_on, 'created_at', a.created_at,
            'done', exists (select 1 from public.toneturn_lesson_results x where x.user_id = me and x.lesson_id = a.lesson_id and x.completed_at >= a.created_at)
          ) order by a.due_on nulls last, a.created_at)
          from public.toneturn_class_assignments a
          where a.class_id = c.id and a.archived_at is null and (a.student_id is null or a.student_id = me)), '[]'::jsonb)
      ) order by m.joined_at)
      from public.toneturn_class_members m
      join public.toneturn_classes c on c.id = m.class_id
      left join public.toneturn_profiles tp on tp.id = c.teacher
      where m.user_id = me), '[]'::jsonb)
  );
end $$;
revoke execute on function public.toneturn_my_classes() from public, anon;
grant execute on function public.toneturn_my_classes() to authenticated;

-- ---------------------------------------------------------------- 6. class_vocal floored

create or replace function public.toneturn_class_vocal(p_class uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(row_to_json(s)::jsonb order by s.name), '[]'::jsonb) from (
    select public.toneturn_student_name((select auth.uid()), m.user_id) as name,
      count(it) as takes,
      round(avg((it->>'score')::numeric) * 100) as score,
      round(avg((it->'m'->>'intonation')::numeric), 1) as intonation,
      round(avg((it->'m'->>'stability')::numeric), 1) as stability,
      round(avg((it->'m'->>'vibratoRegularity')::numeric), 1) as vibrato_evenness,
      round(avg((it->'m'->>'transition')::numeric)) as transition_ms,
      round(avg((it->'m'->>'hit')::numeric)) as right_notes
    from public.toneturn_class_members m
    join public.toneturn_classes c on c.id = m.class_id and c.teacher = (select auth.uid())
    left join public.toneturn_lesson_results x on x.user_id = m.user_id and x.completed_at >= now() - interval '30 days'
      and (x.completed_at at time zone public.toneturn_tz_of(m.user_id))::date
          >= coalesce(public.toneturn_join_floor((select auth.uid()), m.user_id), 'infinity'::date)
    left join lateral jsonb_array_elements(coalesce(x.items, '[]'::jsonb)) it on it->>'skill' = 'technique'
    where m.class_id = p_class and public.toneturn_teacher_can_read2((select auth.uid()), m.user_id)
    group by m.user_id
  ) s;
$$;
revoke execute on function public.toneturn_class_vocal(uuid) from public, anon;
grant execute on function public.toneturn_class_vocal(uuid) to authenticated;

-- ---------------------------------------------------------------- 7. class_comment gated

create or replace function public.toneturn_class_comment(p_submission uuid, p_comment text, p_mark text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  update public.toneturn_class_submissions s
  set comment = nullif(left(regexp_replace(btrim(coalesce(p_comment, '')), '[[:cntrl:]]', '', 'g'), 500), ''),
      mark = case when p_mark in ('great', 'good', 'again') then p_mark else null end,
      commented_at = now()
  where s.id = p_submission
    and public.toneturn_teacher_can_read2(me, s.user_id)
    and exists (select 1 from public.toneturn_class_assignments a join public.toneturn_classes c on c.id = a.class_id
                where a.id = s.assignment_id and c.teacher = me);
  if not found then raise exception 'not your student'; end if;
end $$;
revoke all on function public.toneturn_class_comment(uuid, text, text) from public, anon;
grant execute on function public.toneturn_class_comment(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------- 8. median floor, search_path

create or replace function public.toneturn_class_median(p_class uuid, p_from date)
returns table (day date, tempo real, minutes real, n int) language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.toneturn_classes c join public.toneturn_class_members m on m.class_id = c.id
                 where c.id = p_class and c.show_median and m.user_id = (select auth.uid())) then raise exception 'not available'; end if;
  return query
    with per as (
      select s.day, s.user_id,
             (select avg((t.v #>> '{}')::real) from jsonb_each(case when jsonb_typeof(s.data -> 'tempo') = 'object' then s.data -> 'tempo' else '{}'::jsonb end) as t(k, v)
              where jsonb_typeof(t.v) = 'number') as tempo,
             (select coalesce(sum(mm.minutes), 0)::real from public.toneturn_measured_minutes(s.user_id, s.day, s.day, public.toneturn_tz_of(s.user_id)) mm) as minutes
      from public.toneturn_progress_snapshots s
      join public.toneturn_class_members m on m.user_id = s.user_id and m.class_id = p_class
      where s.day >= greatest(p_from, current_date - 400)
        and s.day >= coalesce(public.toneturn_class_floor(p_class, s.user_id), 'infinity'::date)
    )
    select per.day,
           (percentile_cont(0.5) within group (order by per.tempo))::real,
           (percentile_cont(0.5) within group (order by per.minutes))::real,
           count(*)::int
    from per group by per.day having count(*) >= 3 order by per.day;
end $$;
revoke execute on function public.toneturn_class_median(uuid, date) from public, anon;
grant execute on function public.toneturn_class_median(uuid, date) to authenticated;

create or replace function public.toneturn_class_median_on(p_class uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select c.show_median from public.toneturn_classes c where c.id = p_class and c.teacher = (select auth.uid())), false);
$$;
revoke execute on function public.toneturn_class_median_on(uuid) from public, anon;
grant execute on function public.toneturn_class_median_on(uuid) to authenticated;

create or replace function public.toneturn_class_set_median(p_class uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.toneturn_classes c set show_median = p_on and c.kind = 'group' where c.id = p_class and c.teacher = (select auth.uid());
  if not found then raise exception 'not your class'; end if;
end $$;
revoke execute on function public.toneturn_class_set_median(uuid, boolean) from public, anon;
grant execute on function public.toneturn_class_set_median(uuid, boolean) to authenticated;

-- The legacy put, same behaviour, qualified (the §4.4 merge into units replaces its body later).
create or replace function public.toneturn_snapshot_put(p_day date, p_data jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not signed in'; end if;
  if p_day > current_date + 1 or p_day < current_date - 400 then raise exception 'bad day'; end if;
  insert into public.toneturn_progress_snapshots (user_id, day, data, updated_at)
  values ((select auth.uid()), p_day, p_data, now())
  on conflict (user_id, day) do update set data = excluded.data, updated_at = now();
  delete from public.toneturn_progress_snapshots s where s.user_id = (select auth.uid()) and s.day < current_date - 400;
end $$;
revoke execute on function public.toneturn_snapshot_put(date, jsonb) from public, anon;
grant execute on function public.toneturn_snapshot_put(date, jsonb) to authenticated;
