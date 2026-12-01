-- SPEC-SOCIAL v2.7 §6 step 6 (S3): narrow the shapes S1 kept for one release. NOT APPLIED — dry-run first.
-- APPLY ONLY AFTER the client release that stops reading these fields is deployed (§6 "4, client release"): the S1
-- client (branch social-s1) no longer reads `lessons_done`, `last_active`, `rating`, `rating_provisional` from
-- `toneturn_friends`, nor `players[*].rating` / `rating_provisional` from `toneturn_room_state`.
-- After S1 and this file, no live SOCIAL function reads `p.rating` (PM phase 7 `20270106000000` can drop the columns;
-- note `toneturn_daily_peers`, not a SOCIAL function, still reads `toneturn_profiles.rating` and must move first).
--
-- DRY-RUN CHECKS: select * from public.toneturn_friends() as a fixture user → 17 columns, no lessons_done / last_active /
-- rating / rating_provisional; select public.toneturn_room_state(<room>) -> 'players' -> 0 → no 'rating' key
-- (social-room-no-rating "after S3"); social-live-defs-match: both bodies equal S1's text minus the retired fields.

-- ---------------------------------------------------------------- §3.1 toneturn_friends without the retired columns
drop function if exists public.toneturn_friends();
create function public.toneturn_friends()
returns table (
  user_id uuid, name text, relation text, share text, since timestamptz,
  week_xp integer, total_xp integer, streak integer, best_melody integer, best_rhythm integer, duets integer,
  country text, avatar_icon text, avatar_color text, has_photo boolean, course_levels jsonb, pins jsonb)
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id),
  rel as (
    select (select id from me) as uid, 'me'::text as relation, null::timestamptz as since
    union all
    select case when f.requester = (select id from me) then f.addressee else f.requester end,
           case when f.status = 'accepted' then 'friend'
                when f.requester = (select id from me) then 'outgoing' else 'incoming' end,
           f.created_at
    from public.toneturn_friendships f
    where (select id from me) in (f.requester, f.addressee)
  ),
  v as (
    select r.uid, r.relation, r.since,
           p.country, p.avatar_icon, p.avatar_color, p.avatar_photo, p.course_levels, p.pins,
           case when r.relation in ('me', 'friend') then public.toneturn_share_level(r.uid) end as lvl
    from rel r left join public.toneturn_profiles p on p.id = r.uid
    where r.uid is not null
      and (r.relation = 'me' or not public.toneturn_blocked_either((select id from me), r.uid))
  ),
  g as (
    select v.*,
           v.relation = 'me' or (v.relation = 'friend' and v.lvl = 'activity') as act,
           v.relation = 'me' or (v.relation = 'friend' and v.lvl <> 'nothing') as lev
    from v
  )
  select
    g.uid,
    public.toneturn_public_name(g.uid),
    g.relation,
    g.lvl,
    case when g.relation = 'friend' then g.since end,
    case when g.act then public.toneturn_week_xp_own(g.uid) end,
    case when g.act then (select coalesce(sum(x.xp), 0)::int from public.toneturn_lesson_results x where x.user_id = g.uid) end,
    case when g.act then (select s.cur from public.toneturn_shown_streak(g.uid) s) end,
    case when g.act then (select b.best from public.toneturn_game_bests b where b.user_id = g.uid and b.kind = 'melody') end,
    case when g.act then (select b.best from public.toneturn_game_bests b where b.user_id = g.uid and b.kind = 'rhythm') end,
    case when g.act then (select count(*)::int from public.toneturn_duets d where g.uid in (d.a, d.b) and d.status = 'active') end,
    g.country, g.avatar_icon, g.avatar_color,
    coalesce(g.avatar_photo, false) and (
      g.relation = 'me'
      or (g.relation = 'friend' and public.toneturn_privacy(g.uid, 'photo') in ('friends', 'everyone'))
      or (g.relation in ('incoming', 'outgoing') and public.toneturn_privacy(g.uid, 'photo') = 'everyone')),
    case when g.lev then coalesce(g.course_levels, '{}'::jsonb) end,
    case when g.act then coalesce(g.pins, '[]'::jsonb)
         when g.lev then (select coalesce(jsonb_agg(e.value), '[]'::jsonb)
                          from jsonb_array_elements(coalesce(g.pins, '[]'::jsonb)) as e(value)
                          where not (e.value ->> 'b' ~ '^(P[0-9]{2}|S02|F[0-9]{2})(:|$)')) end    -- effort pins: P, S02, every F (round 2 minor 3)
  from g;
$$;
revoke execute on function public.toneturn_friends() from public, anon;
grant execute on function public.toneturn_friends() to authenticated;

-- ---------------------------------------------------------------- §3.8 toneturn_room_state without the rating keys
create or replace function public.toneturn_room_state(p_room uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_rooms;
  closed_upto int;
begin
  if not public.toneturn_is_room_member(p_room) then raise exception 'not in this room'; end if;
  select * into r from public.toneturn_rooms x where x.id = p_room;
  closed_upto := case when r.round_open then r.round - 1 else r.round end;
  return jsonb_build_object(
    'id', r.id, 'code', r.code, 'host', r.host, 'kind', r.kind, 'rounds', r.rounds, 'seed', r.seed,
    'window_ms', r.window_ms, 'state', r.state, 'round', r.round, 'round_open', r.round_open,
    'answered', r.answered, 'server_now', now(), 'round_started_at', r.round_started_at, 'round_closed_at', r.round_closed_at,
    'host_screen', r.host_screen,
    'me', me,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', p.user_id, 'nickname', p.nickname, 'spectator', p.spectator,
        'answered', exists (select 1 from public.toneturn_room_answers a where a.room_id = p_room and a.user_id = p.user_id and a.round = r.round)
      ) order by p.joined_at)
      from public.toneturn_room_players p where p.room_id = p_room), '[]'::jsonb),
    'results', coalesce((
      select jsonb_agg(jsonb_build_object(
        'round', k.round, 'key', k.answer,
        'answers', coalesce((
          select jsonb_agg(jsonb_build_object('user_id', a.user_id, 'answer', a.answer, 'time_ms', a.time_ms, 'correct', a.correct, 'points', a.points))
          from public.toneturn_room_answers a where a.room_id = p_room and a.round = k.round), '[]'::jsonb)
      ) order by k.round)
      from public.toneturn_room_keys k where k.room_id = p_room and k.round <= closed_upto), '[]'::jsonb)
  ) || case when r.kind like 'bingo-%' then jsonb_build_object('claims', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', c.user_id, 'marks', c.marks, 'called', c.called, 'at', c.created_at)
                       order by c.created_at, c.user_id)
      from public.toneturn_bingo_claims c where c.room_id = p_room), '[]'::jsonb))
    else '{}'::jsonb end;
end $$;
revoke execute on function public.toneturn_room_state(uuid) from public, anon;
grant execute on function public.toneturn_room_state(uuid) to authenticated;
