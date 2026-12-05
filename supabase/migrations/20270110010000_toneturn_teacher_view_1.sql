-- SPEC-TEACHER-VIEW v32.5 §4.3 "Migration …_teacher_view_1 (phase 1)": `toneturn_teacher_student(p_student, p_from)`,
-- the student page's one read. NOT APPLIED — dry-run first: begin; \i 20270110000000…_0b.sql; \i this file;
-- \i tests/sql/teacherView0.sql; rollback;
--
-- Gate: can_read. Floor: greatest(p_from, today − 400) and ≥ coalesce(floor, 'infinity') on every set.
-- Fixed keys (tv-teacher-rpc-keys): enrolment, profile, levels, days, sessions, tests, snapshots, submissions, starts.
--   • `tests` is the one addition to §4.3's list: Z2's level-test event ("Level test · Keys") needs the test rows'
--     day and course, and no other key carries them (sessions exclude `test` rows by §4.2);
--   • sessions (§4.2): rows of one kind on one local day, each starting ≤ 45 min after the previous one ended; a row
--     starts at completed_at − duration_ms (or completed_at when unknown); `test`, `games`, `reward` and `self` rows form
--     none. Per session: part of day (from the first row), kind, measured minutes, `unknown` (a row without a usable
--     duration), summed `clean` and the distinct lesson ids;
--   • never returned: the private note, raw `items`, `missed`, row-level first_try / total, times finer than part of day;
--   • snapshots: device fields stripped (toneturn_snapshot_strip) until snapshot_project ships.

create or replace function public.toneturn_teacher_student(p_student uuid, p_from date default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  tz text := public.toneturn_tz_of(p_student);
  today date := (now() at time zone public.toneturn_tz_of(p_student))::date;
  fl date;
  f date;
  p record;
  e record;
begin
  if me is null then raise exception 'sign in first'; end if;
  if not public.toneturn_teacher_can_read2(me, p_student) then raise exception 'not your student'; end if;
  fl := public.toneturn_join_floor(me, p_student);
  if fl is null then raise exception 'not your student'; end if;
  f := greatest(coalesce(p_from, today - 84), today - 400, fl);
  select * into p from public.toneturn_profiles x where x.id = p_student;
  select * into e from public.toneturn_teacher_students x where x.teacher = me and x.student = p_student;
  return jsonb_build_object(
    'enrolment', jsonb_build_object(
      'name', public.toneturn_student_name(me, p_student),
      'lesson_dow', e.lesson_dow,
      'status', coalesce(e.status, 'active'),
      'joined_at', (select to_char((min(m.joined_at) at time zone tz)::date, 'YYYY-MM-DD')
                    from public.toneturn_class_members m join public.toneturn_classes c on c.id = m.class_id
                    where c.teacher = me and m.user_id = p_student),
      'share_history', coalesce(e.share_history, false),
      'floor_day', to_char(fl, 'YYYY-MM-DD')),
    'profile', jsonb_build_object(
      'week_xp', public.toneturn_week_xp_own(p_student),
      'total_xp', coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = p_student), 0),
      'streak', (select s.cur from public.toneturn_shown_streak(p_student) s),
      'league', (select l.tier from public.toneturn_leagues l where l.user_id = p_student and l.week = date_trunc('week', now() at time zone 'utc')::date),
      'best_melody', (select g.best from public.toneturn_game_bests g where g.user_id = p_student and g.kind = 'melody'),
      'best_rhythm', (select g.best from public.toneturn_game_bests g where g.user_id = p_student and g.kind = 'rhythm'),
      'country', p.country, 'avatar_icon', p.avatar_icon, 'avatar_color', p.avatar_color,
      'has_photo', coalesce(p.avatar_photo, false) and not coalesce(p.photo_held, false)
                   and public.toneturn_privacy(p_student, 'photo') in ('friends', 'everyone')),
    -- course_levels v2 as stored (PM §2.10), non-object values dropped
    'levels', coalesce((select jsonb_object_agg(c.key, c.value) from jsonb_each(case when jsonb_typeof(p.course_levels) = 'object' then p.course_levels else '{}'::jsonb end) c
                        where jsonb_typeof(c.value) = 'object'), '{}'::jsonb),
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', to_char(d.day, 'YYYY-MM-DD'), 'practised', d.pr, 'minutes', d.m, 'self_minutes', d.sm,
        'unknown_rows', d.unk, 'kinds', d.kinds) order by d.day)
      from (
        select m.day, bool_or(m.practised) as pr, coalesce(sum(m.minutes), 0) as m, max(m.self_minutes) as sm,
               coalesce(sum(m.unknown_rows), 0) as unk,
               coalesce(jsonb_object_agg(m.kind, m.minutes) filter (where m.kind is not null and m.minutes > 0), '{}'::jsonb) as kinds
        from public.toneturn_measured_minutes(p_student, f, today, tz) m
        group by m.day) d), '[]'::jsonb),
    'sessions', coalesce((
      with r as (
        select x.lesson_id, x.first_try, x.completed_at,
               public.toneturn_result_kind(x.session_id, x.lesson_id) as k,
               case when x.duration_ms >= 5000 then least(x.duration_ms, 10800000) end as ms,
               (x.completed_at at time zone tz)::date as d
        from public.toneturn_lesson_results x
        where x.user_id = p_student
          and x.completed_at >= (f::timestamp at time zone tz)
          and x.completed_at >= x.created_at - interval '90 days' and x.completed_at <= x.created_at + interval '5 minutes'
      ),
      o as (
        select r.*, r.completed_at - coalesce(r.ms, 0) * interval '1 millisecond' as st,
               lag(r.completed_at) over (partition by r.d, r.k order by r.completed_at - coalesce(r.ms, 0) * interval '1 millisecond', r.completed_at) as prev_end
        from r where r.k not in ('test', 'games', 'reward', 'self')
      ),
      g as (
        select o.*, sum(case when o.prev_end is null or o.st > o.prev_end + interval '45 minutes' then 1 else 0 end)
                      over (partition by o.d, o.k order by o.st, o.completed_at) as sn
        from o
      )
      select jsonb_agg(jsonb_build_object(
        'day', to_char(s.d, 'YYYY-MM-DD'), 'part', public.toneturn_part_of_day(s.st, tz), 'kind', s.k,
        'minutes', round(s.m, 1), 'unknown', s.unk, 'clean', s.clean, 'lessons', s.lessons) order by s.d, s.st)
      from (
        select g.d, g.k, g.sn, min(g.st) as st, coalesce(sum(g.ms) / 60000.0, 0) as m, bool_or(g.ms is null) as unk,
               sum(g.first_try)::int as clean, jsonb_agg(distinct g.lesson_id) as lessons
        from g group by g.d, g.k, g.sn) s), '[]'::jsonb),
    'tests', coalesce((
      select jsonb_agg(jsonb_build_object('day', to_char((x.completed_at at time zone tz)::date, 'YYYY-MM-DD'), 'course', t.course, 'complete', t.complete)
             order by x.completed_at)
      from public.toneturn_lesson_results x
      cross join lateral public.toneturn_test_of(x.session_id) t
      where x.user_id = p_student and x.completed_at >= (f::timestamp at time zone tz)), '[]'::jsonb),
    'snapshots', coalesce((
      select jsonb_agg(jsonb_build_object('day', to_char(s.day, 'YYYY-MM-DD'), 'data', public.toneturn_snapshot_strip(s.data) - 'minutes') order by s.day)
      from public.toneturn_progress_snapshots s where s.user_id = p_student and s.day >= f), '[]'::jsonb),
    'submissions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'assignment', s.assignment_id,
        'day', to_char((s.created_at at time zone tz)::date, 'YYYY-MM-DD'),
        'part', public.toneturn_part_of_day(s.created_at, tz),
        'score', s.score, 'minutes', nullif(s.minutes, 0), 'metrics', s.metrics, 'comment', s.comment, 'mark', s.mark) order by s.created_at desc)
      from public.toneturn_class_submissions s
      join public.toneturn_class_assignments a on a.id = s.assignment_id
      join public.toneturn_classes c on c.id = a.class_id and c.teacher = me
      where s.user_id = p_student and (s.created_at at time zone tz)::date >= f), '[]'::jsonb),
    'starts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'course', t.course, 'area', t.area, 'level', t.level, 'at', t.at,
        'status', case when exists (
            select 1 from public.toneturn_drill_items di
            where di.user_id = p_student and di.item_id = 'ax:' || t.course || ':store'
              and di.state -> 'placedTier' -> t.area ->> 'src' = 'teacher'
              and (di.state -> 'placedTier' -> t.area ->> 'at') is not null
              and (di.state -> 'placedTier' -> t.area ->> 'at') = to_char(t.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
          then 'applied' else 'replaced' end) order by t.course, t.area)
      from public.toneturn_teacher_starts t where t.teacher = me and t.student = p_student), '[]'::jsonb)
  );
end $$;
revoke execute on function public.toneturn_teacher_student(uuid, date) from public, anon;
grant execute on function public.toneturn_teacher_student(uuid, date) to authenticated;
