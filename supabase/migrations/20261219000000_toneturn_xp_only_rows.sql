-- ToneTurn: XP-only result rows never count as practice (SPEC-DIAGNOSTIC-FEEDBACK Appendix A, A.1 + A.4).
-- Momentum's bonus rows ('momentum-bonus') and the sharer's bonus rows ('challenge-learned') carry XP only. They keep
-- counting for XP, the streak and practice days (toneturn_streak, toneturn_practised_on, the class board's and the
-- digest's 'days' are unchanged on purpose), but never as minutes, clean answers, sessions or lessons.
-- Each function is copied from its latest definition; only the named lines change. No data change except the digest
-- link hashing (0 links when written).

-- ---------------------------------------------------------------- 1. week measure (friend quest, class board)
-- latest: 20261130120000_toneturn_social_round.sql:38-47; adds the XP-only filter to minutes and clean.
create or replace function public.toneturn_week_measure(p_user uuid, p_week date, p_metric text)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce(case p_metric
    when 'clean' then sum(r.first_try)
    else floor(sum(r.total) / 3.0) end, 0)::int
  from public.toneturn_lesson_results r
  where r.user_id = p_user and r.completed_at >= p_week::timestamptz and r.completed_at < (p_week + 7)::timestamptz
    and r.lesson_id not like 'log:%'
    and r.lesson_id not in ('momentum-bonus', 'challenge-learned');
$$;
revoke execute on function public.toneturn_week_measure(uuid, date, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 2. digest links: store sha256(token) (A.4 item 2)
-- A DB or backup read yields no working parent link. The plaintext token is returned once by link-create and lives
-- only in the parent's URL fragment. The column's check (20..64 chars) admits the 64-char hex hash.
-- Once only (a re-run neither renames again nor hashes a hash): existing links are re-hashed in place.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'toneturn_digest_links' and column_name = 'token') then
    alter table public.toneturn_digest_links rename column token to token_hash;
    update public.toneturn_digest_links set token_hash = encode(pg_catalog.sha256(convert_to(token_hash, 'UTF8')), 'hex');
  end if;
end $$;

-- latest: 20261125000000_toneturn_teacher_loop.sql:160-170; inserts the hash, still returns the plaintext token.
create or replace function public.toneturn_digest_link_create()
returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  t text := replace(replace(encode(extensions.gen_random_bytes(18), 'base64'), '/', '_'), '+', '-');
begin
  if me is null then raise exception 'sign in first'; end if;
  insert into public.toneturn_digest_links (token_hash, user_id) values (encode(pg_catalog.sha256(convert_to(t, 'UTF8')), 'hex'), me)
  on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now();
  return t;
end $$;

-- ---------------------------------------------------------------- 3. parent digest (A.1 sessions; A.4 guard + hash)
-- latest: 20261125000000_toneturn_teacher_loop.sql:178-206.
create or replace function public.toneturn_digest(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid;
  tz text;
begin
  if p_token is null or char_length(p_token) not between 20 and 64 then return null; end if;
  select d.user_id into u from public.toneturn_digest_links d where d.token_hash = encode(pg_catalog.sha256(convert_to(p_token, 'UTF8')), 'hex');
  if u is null then return null; end if;
  select coalesce(p.tz, 'UTC') into tz from public.toneturn_profiles p where p.id = u;
  return jsonb_build_object(
    'name', coalesce((select nullif(p.display_name, '') from public.toneturn_profiles p where p.id = u), 'Student'),
    'streak', public.toneturn_streak(u, coalesce(tz, 'UTC')),
    'sessions', (select count(*) from public.toneturn_lesson_results x where x.user_id = u and x.completed_at >= now() - interval '7 days'
                 and x.lesson_id not in ('momentum-bonus', 'challenge-learned')),
    'xp', coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = u and x.completed_at >= now() - interval '7 days'), 0),
    'days', (select count(distinct (x.completed_at at time zone coalesce(tz, 'UTC'))::date) from public.toneturn_lesson_results x
             where x.user_id = u and x.completed_at >= now() - interval '7 days'),
    'minutes', coalesce((select sum(s.minutes) from public.toneturn_class_submissions s where s.user_id = u and s.created_at >= now() - interval '7 days'), 0),
    'mastered', coalesce((
      select jsonb_agg(z.skill order by z.skill) from (
        select it->>'skill' as skill
        from public.toneturn_lesson_results x, jsonb_array_elements(coalesce(x.items, '[]'::jsonb)) it
        where x.user_id = u and x.completed_at >= now() - interval '30 days' and it ? 'skill'
        group by it->>'skill'
        having count(*) >= 10 and count(*) filter (where (it->>'correct')::boolean) >= 0.85 * count(*)) z), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object('at', s.commented_at, 'comment', s.comment, 'mark', s.mark) order by s.commented_at desc)
      from (select * from public.toneturn_class_submissions s where s.user_id = u and s.comment is not null order by s.commented_at desc limit 3) s), '[]'::jsonb)
  );
end $$;
-- A.4 item 1: no PUBLIC execute; token holders call it as anon or authenticated.
revoke all on function public.toneturn_digest(text) from public;
grant execute on function public.toneturn_digest(text) to anon, authenticated;

-- ---------------------------------------------------------------- 4. teacher's classes (lessons_done)
-- latest: 20261216000000_toneturn_teacher_1a.sql:322-381.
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
        'assignments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', a.id, 'lesson_id', a.lesson_id, 'due_on', a.due_on, 'created_at', a.created_at, 'student_id', a.student_id,
            'done', (select count(*) from public.toneturn_class_members m
                     where m.class_id = c.id and (a.student_id is null or a.student_id = m.user_id)
                       and exists (select 1 from public.toneturn_lesson_results x
                       where x.user_id = m.user_id and x.lesson_id = a.lesson_id and x.completed_at >= a.created_at))
          ) order by a.created_at desc)
          from public.toneturn_class_assignments a where a.class_id = c.id and a.archived_at is null), '[]'::jsonb),
        'students', coalesce((
          select jsonb_agg(jsonb_build_object(
            'user_id', m.user_id,
            'name', public.toneturn_student_name(me, m.user_id),
            'rating', p.rating, 'rating_provisional', p.rating_provisional,
            'lessons_done', (select count(distinct x.lesson_id) from public.toneturn_lesson_results x
                             where x.user_id = m.user_id and x.lesson_id not in ('placement', 'review', 'weekly-puzzle', 'runs-workshop', 'momentum-bonus', 'challenge-learned')),
            'week_xp', coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = m.user_id and x.completed_at >= now() - interval '7 days'), 0),
            'streak', public.toneturn_streak(m.user_id, coalesce(p.tz, 'UTC')),
            'last_active', (select max(x.completed_at) from public.toneturn_lesson_results x where x.user_id = m.user_id),
            'skills', coalesce((
              select jsonb_object_agg(s.skill, jsonb_build_object('n', s.n, 'correct', s.correct))
              from (
                select it->>'skill' as skill, count(*) as n, count(*) filter (where (it->>'correct')::boolean) as correct
                from public.toneturn_lesson_results x, jsonb_array_elements(coalesce(x.items, '[]'::jsonb)) it
                where x.user_id = m.user_id and x.completed_at >= now() - interval '30 days' and it ? 'skill'
                group by it->>'skill'
              ) s), '{}'::jsonb)
          ) order by public.toneturn_student_name(me, m.user_id))
          from public.toneturn_class_members m left join public.toneturn_profiles p on p.id = m.user_id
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

-- ---------------------------------------------------------------- 5. friends list (lesson count)
-- latest: 20261127000000_toneturn_course_levels.sql:69-118. returns table: drop + create with the identical header.
drop function if exists public.toneturn_friends();
create function public.toneturn_friends()
returns table (user_id uuid, name text, relation text, week_xp integer, total_xp integer, streak integer, lessons_done integer,
  best_melody integer, best_rhythm integer, last_active timestamptz, rating integer, rating_provisional boolean,
  country text, avatar_icon text, avatar_color text, has_photo boolean, course_levels jsonb)
language sql stable security definer set search_path = '' as $$
  with me as (
    select auth.uid() as id, coalesce((select tz from public.toneturn_profiles where id = auth.uid()), 'UTC') as tz
  ),
  rel as (
    select (select id from me) as uid, 'me'::text as relation
    union all
    select case when f.requester = (select id from me) then f.addressee else f.requester end,
           case when f.status = 'accepted' then 'friend'
                when f.requester = (select id from me) then 'outgoing' else 'incoming' end
    from public.toneturn_friendships f
    where (select id from me) in (f.requester, f.addressee)
  ),
  week_start as (
    select (date_trunc('week', now() at time zone (select tz from me)) at time zone (select tz from me)) as ws
  )
  select
    r.uid,
    coalesce(nullif(p.nickname, ''), nullif(p.display_name, ''), 'Player'),
    r.relation,
    case when r.relation in ('me', 'friend') then coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = r.uid and x.completed_at >= (select ws from week_start)), 0)::int end,
    case when r.relation in ('me', 'friend') then coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = r.uid), 0)::int end,
    case when r.relation in ('me', 'friend') then public.toneturn_streak(r.uid, coalesce(p.tz, 'UTC')) end,
    case when r.relation in ('me', 'friend') then (select count(distinct x.lesson_id) from public.toneturn_lesson_results x
      where x.user_id = r.uid and x.lesson_id not in ('placement', 'review', 'weekly-puzzle', 'runs-workshop', 'momentum-bonus', 'challenge-learned'))::int end,
    case when r.relation in ('me', 'friend') then (select g.best from public.toneturn_game_bests g where g.user_id = r.uid and g.kind = 'melody') end,
    case when r.relation in ('me', 'friend') then (select g.best from public.toneturn_game_bests g where g.user_id = r.uid and g.kind = 'rhythm') end,
    case when r.relation in ('me', 'friend') then (select max(x.completed_at) from public.toneturn_lesson_results x where x.user_id = r.uid) end,
    p.rating,
    p.rating_provisional,
    p.country,
    p.avatar_icon,
    p.avatar_color,
    coalesce(p.avatar_photo, false) and (
      r.relation = 'me'
      or (r.relation = 'friend' and public.toneturn_privacy(r.uid, 'photo') in ('friends', 'everyone'))
      or (r.relation in ('incoming', 'outgoing') and public.toneturn_privacy(r.uid, 'photo') = 'everyone')),
    case when r.relation in ('me', 'friend') then coalesce(p.course_levels, '{}'::jsonb) end
  from rel r
  left join public.toneturn_profiles p on p.id = r.uid
  where r.uid is not null
    and (r.relation = 'me' or not public.toneturn_blocked_either((select id from me), r.uid));
$$;
revoke execute on function public.toneturn_friends() from public, anon;
grant execute on function public.toneturn_friends() to authenticated;
