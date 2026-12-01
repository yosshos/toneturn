-- "Share my stats" enforced on the server for the friends list, NOW (closed-beta safety floor, owner 2026-12-01),
-- ahead of SPEC-SOCIAL S1 (§3.1), which replaces this whole function (drop + create with its final shape).
-- DRAFT: not applied. Needs 20270101000000_toneturn_social_v2_helpers.sql (toneturn_share_level). Unplanned lane: S0
-- plus one second (SPEC-SOCIAL §6).
--
-- What changes against the live body (20261219000000_toneturn_xp_only_rows.sql:151):
--   * a new last column `share` (the friend's own effective share level, §2.1), served for the me and friend rows, so
--     the client reads the FRIEND's value, never the viewer's;
--   * effort fields (week_xp, total_xp, streak, lessons_done, bests, last_active, rating) are null for a friend whose
--     share is not 'activity'; course_levels is null when it is 'nothing' (§2.1 classes of data);
--   * the name comes from toneturn_public_name (nickname rule, §2.4) instead of display_name;
--   * rating is no longer served to friends (PM step 7 direction; S1 nulls it for everyone).
-- Column order is unchanged up to `course_levels`, so the live client keeps reading by name.
--
-- DRY RUN FIRST: `begin; <this file>; select * from public.toneturn_friends(); rollback;` as a signed-in test user with
-- one friend at each share level (social-share-server-enforced, §7): at 'levels' the effort columns are null and
-- course_levels is served; at 'nothing' course_levels is null too; requests get identity only; the me row gets all.

drop function if exists public.toneturn_friends();
create function public.toneturn_friends()
returns table (user_id uuid, name text, relation text, week_xp integer, total_xp integer, streak integer, lessons_done integer,
  best_melody integer, best_rhythm integer, last_active timestamptz, rating integer, rating_provisional boolean,
  country text, avatar_icon text, avatar_color text, has_photo boolean, course_levels jsonb, share text)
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
  ),
  v as (
    select r.uid, r.relation,
           case when r.relation in ('me', 'friend') then public.toneturn_share_level(r.uid) end as lvl
    from rel r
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
    case when g.act then coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = g.uid and x.completed_at >= (select ws from week_start)), 0)::int end,
    case when g.act then coalesce((select sum(x.xp) from public.toneturn_lesson_results x where x.user_id = g.uid), 0)::int end,
    case when g.act then public.toneturn_streak(g.uid, coalesce(p.tz, 'UTC')) end,
    case when g.act then (select count(distinct x.lesson_id) from public.toneturn_lesson_results x
      where x.user_id = g.uid and x.lesson_id not in ('placement', 'review', 'weekly-puzzle', 'runs-workshop', 'momentum-bonus', 'challenge-learned'))::int end,
    case when g.act then (select b.best from public.toneturn_game_bests b where b.user_id = g.uid and b.kind = 'melody') end,
    case when g.act then (select b.best from public.toneturn_game_bests b where b.user_id = g.uid and b.kind = 'rhythm') end,
    case when g.act then (select max(x.completed_at) from public.toneturn_lesson_results x where x.user_id = g.uid) end,
    case when g.relation = 'me' then p.rating end,
    case when g.relation = 'me' then p.rating_provisional end,
    p.country,
    p.avatar_icon,
    p.avatar_color,
    coalesce(p.avatar_photo, false) and (
      g.relation = 'me'
      or (g.relation = 'friend' and public.toneturn_privacy(g.uid, 'photo') in ('friends', 'everyone'))
      or (g.relation in ('incoming', 'outgoing') and public.toneturn_privacy(g.uid, 'photo') = 'everyone')),
    case when g.lev then coalesce(p.course_levels, '{}'::jsonb) end,
    g.lvl
  from g
  left join public.toneturn_profiles p on p.id = g.uid;
$$;
revoke execute on function public.toneturn_friends() from public, anon;
grant execute on function public.toneturn_friends() to authenticated;
