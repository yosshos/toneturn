-- League privacy (AUDIT-ZOOMOUT-B G2 / R3, SPEC-SOCIAL §8 and §2): the weekly league named members by the Google
-- display_name. Members are now named like every other board: the nickname via toneturn_public_name ("Player" when
-- none), "Player" for anyone whose onBoards privacy is 'anonymous', and "Player" for young players (under 13), who
-- are never named to the strangers in a cohort. The viewer always sees their own nickname. Nothing else changes:
-- the body is 20261121000000_toneturn_league_placement.sql with only the member name expression replaced.
-- The same leak sat in the two friends-only boards (toneturn_daily_board_band, toneturn_game_board, from
-- 20261128000000_toneturn_game_tiers.sql): they now use the same nickname + 'anonymous' rule (friends only, so young
-- players are named to their friends, as on the phrase board). Only the name expression changes in each.
-- Safe to re-run.

create or replace function public.toneturn_league()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  wk date := date_trunc('week', now() at time zone 'utc')::date;
  prev public.toneturn_leagues;
  last public.toneturn_leagues;
  mine public.toneturn_leagues;
  t int;
  c int;
  rk int;
  n int;
  r int;
  px int;
begin
  if me is null then raise exception 'sign in first'; end if;
  select * into mine from public.toneturn_leagues l where l.user_id = me and l.week = wk;
  if mine.user_id is null then
    select * into prev from public.toneturn_leagues l where l.user_id = me and l.week = wk - 7;
    if prev.user_id is not null then
      px := public.toneturn_week_xp(me, prev.week);
      select count(*) into n from public.toneturn_leagues l where l.week = prev.week and l.tier = prev.tier and l.cohort = prev.cohort;
      select 1 + count(*) into rk from public.toneturn_leagues l
        where l.week = prev.week and l.tier = prev.tier and l.cohort = prev.cohort
          and public.toneturn_week_xp(l.user_id, l.week) > px;
      t := prev.tier + public.toneturn_league_move(prev.tier, rk, n, px);
    else
      select * into last from public.toneturn_leagues l where l.user_id = me and l.week < wk order by l.week desc limit 1;
      if last.user_id is not null then
        t := case when last.tier >= 5 then last.tier - 1 else last.tier end;
      else
        select p.rating into r from public.toneturn_profiles p where p.id = me;
        t := case when r is null or r < 1000 then 1 when r < 1150 then 2 when r < 1300 then 3 else 4 end;
      end if;
    end if;
    t := greatest(1, least(7, t));
    select l.cohort into c from public.toneturn_leagues l where l.week = wk and l.tier = t
      group by l.cohort having count(*) < 30 order by l.cohort limit 1;
    if c is null then
      select coalesce(max(l.cohort), 0) + 1 into c from public.toneturn_leagues l where l.week = wk and l.tier = t;
    end if;
    insert into public.toneturn_leagues (user_id, week, tier, cohort) values (me, wk, t, c) returning * into mine;
  end if;
  return jsonb_build_object(
    'week', wk, 'ends_at', (wk + 7)::timestamptz, 'tier', mine.tier, 'cohort', mine.cohort,
    'best_tier', (select max(l.tier) from public.toneturn_leagues l where l.user_id = me),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('name', case when x.user_id = me then public.toneturn_public_name(me) when public.toneturn_is_young(x.user_id) or public.toneturn_privacy(x.user_id, 'onBoards') = 'anonymous' then 'Player' else public.toneturn_public_name(x.user_id) end, 'xp', x.xp, 'me', x.user_id = me) order by x.xp desc, x.joined_at)
      from (
        select l.user_id, l.joined_at, public.toneturn_week_xp(l.user_id, wk) as xp
        from public.toneturn_leagues l where l.week = wk and l.tier = mine.tier and l.cohort = mine.cohort
      ) x left join public.toneturn_profiles p on p.id = x.user_id), '[]'::jsonb)
  );
end $$;
revoke execute on function public.toneturn_league() from public, anon;
grant execute on function public.toneturn_league() to authenticated;

create or replace function public.toneturn_daily_board_band(p_day date, p_band text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  mine public.toneturn_daily_results;
  n int;
  rk int;
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_band not in ('soft', 'mid', 'loud') then raise exception 'unknown band'; end if;
  select count(*) into n from public.toneturn_daily_results r where r.day = p_day and r.band = p_band;
  select * into mine from public.toneturn_daily_results r where r.day = p_day and r.band = p_band and r.user_id = me;
  if mine.user_id is not null then
    select 1 + count(*) into rk from public.toneturn_daily_results r where r.day = p_day and r.band = p_band and r.points > mine.points;
  end if;
  return jsonb_build_object(
    'day', p_day,
    'band', p_band,
    'players', n,
    'me', case when mine.user_id is null then null else jsonb_build_object(
      'points', mine.points, 'correct', mine.correct, 'squares', mine.squares, 'rank', rk,
      'top_percent', ceil(100.0 * rk / greatest(n, 1))::int) end,
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', case when r.user_id = me then public.toneturn_public_name(me) when public.toneturn_privacy(r.user_id, 'onBoards') = 'anonymous' then 'Player' else public.toneturn_public_name(r.user_id) end, 'points', r.points, 'squares', r.squares, 'me', r.user_id = me
      ) order by r.points desc, r.created_at)
      from public.toneturn_daily_results r
      left join public.toneturn_profiles p on p.id = r.user_id
      where r.day = p_day and r.band = p_band and (r.user_id = me or exists (
        select 1 from public.toneturn_friendships f
        where f.status = 'accepted' and ((f.requester = me and f.addressee = r.user_id) or (f.addressee = me and f.requester = r.user_id))
      ))), '[]'::jsonb)
  );
end $$;

create or replace function public.toneturn_game_board(p_game text, p_tier int)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', case when b.user_id = (select auth.uid()) then public.toneturn_public_name(b.user_id) when public.toneturn_privacy(b.user_id, 'onBoards') = 'anonymous' then 'Player' else public.toneturn_public_name(b.user_id) end, 'best', b.best, 'me', b.user_id = (select auth.uid()))
    order by b.best desc, b.updated_at), '[]'::jsonb)
  from public.toneturn_game_tier_bests b
  left join public.toneturn_profiles p on p.id = b.user_id
  where b.game = p_game and b.tier = p_tier and b.week = date_trunc('week', now() at time zone 'utc')::date
    and (b.user_id = (select auth.uid()) or exists (
      select 1 from public.toneturn_friendships f
      where f.status = 'accepted' and ((f.requester = (select auth.uid()) and f.addressee = b.user_id) or (f.addressee = (select auth.uid()) and f.requester = b.user_id))));
$$;
