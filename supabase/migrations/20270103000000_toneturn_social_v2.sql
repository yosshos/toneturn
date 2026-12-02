-- SPEC-SOCIAL v2.7 §6 step 4 (S1): the final bodies of the social functions. NOT APPLIED — dry-run first
-- (`begin; <this file>; <checks below>; rollback;`, census before and after, memory owner-blanket-ok).
--
-- ORDER: after S0 `20270101000000` and the interim friends reader `20270101000001` (both live) and TV phase 0
-- `20270102000000` (it defines `toneturn_result_kind`, `toneturn_class_floor`, the class week columns and
-- `toneturn_board_days`, all called here). Before BADGES `20270104000000` and S3 `20270105000000`.
--
-- IN THIS FILE (§6 row 4):
--   0. stand-ins for two TV helpers that TV phase 0 pass 3 has not shipped yet (`toneturn_shown_streak`, the
--      5-argument `toneturn_week_measure`). Created ONLY when missing, with TV's exact signatures (TV §4.3), so TV's
--      later `create or replace` takes over without a drop. See the block for what each stand-in does;
--   1. §2.5  `toneturn_streak_cover`, `toneturn_report_streak_cover`, §3.5 `toneturn_practised_on`, `toneturn_day_state`;
--   2. §3.1  `toneturn_friends` (drop + create; S3 drops the four null columns);
--   3. §3.2  `toneturn_league` (PM step 4: a new player starts at tier 1, no rating read; the block rule on names);
--   4. §3.4  feed: payload validator, census delete, CHECKs, `post_activity`, `friends_activity`, `cheer`;
--   5. §3.6  `toneturn_duets_view` (drop + create, + `kept_today`; C6 "kept together");
--   6. §3.7  nudges: `practise` / `duet` only;
--   7. §3.8  rooms: server names (`toneturn_room_name`), the legacy `toneturn_room_create` dropped, kind / rounds
--      CHECKs with the three Bingo kinds, `room_state` (rating null, Bingo `claims`), `room_answer` (Bingo no-op),
--      `toneturn_bingo_claims` + `toneturn_bingo_claim`;
--   8. §3.9  class board: `board_self_hidden`, `toneturn_class_hide_me`, `toneturn_class_week`, `class_board`,
--      `class_settings`, the one-time goal re-key;
--   9. §3.10 `toneturn_quest_view` (5-argument week measure, UTC week);
--  10. §3.11 `toneturn_name_for`, `toneturn_duels_mine`, `toneturn_duel_notify`;
--  11. drop the 3-argument `toneturn_week_measure` (its last callers moved above).
--
-- KNOWN GAP (TV-owned, not here): the class board's gate-0 consent filter (§3.9 "Who has a row") needs TV's
-- `toneturn_teacher_gates`, which does not exist yet; the board keeps the live rule (every current member with a floor).
-- Add the filter in the TV migration that creates the gates table (a `-- SPEC-SOCIAL v2.7 §3.9` header, §7
-- social-live-defs-match).
--
-- FRESH START (manual procedure, §2.5): clear `toneturn_streak_cover` exactly when `toneturn_streak_days` is cleared,
-- never under keepStreak.
--
-- DRY-RUN CHECKS (inside the transaction; §6 "S1 dry-run checks"):
--   • census before: select kind, count(*) from public.toneturn_activity group by kind;  (2026-12-01 live: streak 1,
--     rank 2, level 4 (pp–ff strings), badge 5 (v1 ids) → the delete below removes 11, keeps the streak row);
--     select message, count(*) from public.toneturn_nudges group by message;            (live: 0 rows)
--     select kind, rounds, count(*) from public.toneturn_rooms group by 1, 2;          (live: 0 rows)
--     select count(*) from public.toneturn_room_players where char_length(nickname) > 16;  (live: 0)
--   • after: select count(*) from public.toneturn_activity a where not public.toneturn_activity_payload_ok(a.kind, a.payload); → 0
--   • select proname from pg_proc where pronamespace = 'public'::regnamespace and proname like 'toneturn_%'
--       and prosrc ~ 'p\.rating|pr\.rating';  → only PM's own writers (toneturn_report_rating) — the league and room_state no longer
--   • ... and prosrc ~ 'display_name' → only the §7 social-no-display-name allow-list (student_name, digest, my_classes,
--       set_profile, reset_nickname, my_profile) plus TV's not-yet-floored class_vocal until TV moves it
--   • select to_regprocedure('public.toneturn_room_create(text, integer, bigint, text[], text)'); → null
--   • select to_regprocedure('public.toneturn_week_measure(uuid, date, text)'); → null
--   • the fixtures of tests/sql/socialContract.sql (run as a signed-in fixture user, see that file).

-- ================================================================ 0. TV stand-ins (only when missing)

do $stand_in$
begin
  -- TV §4.3 toneturn_shown_streak: the one reader of the reported streak. Until devices report dev[id].streak
  -- (TV phase 0 pass 3) no entry can qualify, so this is TV's own fallback branch: cur = toneturn_streak, every date
  -- null (§2.5 "Stated limit": only durable data — practice and covered-day rows — then make a duet day alive).
  if to_regprocedure('public.toneturn_shown_streak(uuid)') is null then
    execute $f$
      create function public.toneturn_shown_streak(p_user uuid)
      returns table (cur int, alive_through date, pending_through date, run_from date)
      language sql stable security definer set search_path = '' as $b$
        select public.toneturn_streak(p_user, coalesce((select nullif(p.tz, '') from public.toneturn_profiles p where p.id = p_user), 'UTC')),
               null::date, null::date, null::date
      $b$;
      revoke all on function public.toneturn_shown_streak(uuid) from public, anon, authenticated;
    $f$;
  end if;

  -- TV §4.3 toneturn_week_measure(p_user, p_from, p_to, p_metric, p_tz): the dates [p_from, p_to] in p_tz.
  -- Stand-in until TV's measured-minutes helper and the frozen toneturn_board_days copy land:
  --   'days'    = local days with a row of a practice kind (not reward, self, test or games), created by the end of
  --               p_to + 1 day (TV's created_at rule);
  --   'clean'   = Σ first_try over the measured kinds (technique, improv, repertoire, ear, other);
  --   'minutes' = the live rule (⌊Σ total / 3⌋) over every kind but reward, self and test.
  if to_regprocedure('public.toneturn_week_measure(uuid, date, date, text, text)') is null then
    execute $f$
      create function public.toneturn_week_measure(p_user uuid, p_from date, p_to date, p_metric text, p_tz text)
      returns int language sql stable security definer set search_path = '' as $b$
        with z as (select coalesce(nullif(p_tz, ''), 'UTC') as tz),
        r as (
          select x.first_try, x.total, x.completed_at, x.created_at, public.toneturn_result_kind(x.session_id, x.lesson_id) as k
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
          else (select floor(sum(r.total) / 3.0) from r where r.k not in ('reward', 'self', 'test')) end, 0)::int
      $b$;
      revoke all on function public.toneturn_week_measure(uuid, date, date, text, text) from public, anon, authenticated;
    $f$;
  end if;
end $stand_in$;

-- ================================================================ 1. §2.5 covered days, §3.5 practised_on, day state

create table if not exists public.toneturn_streak_cover (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('rest', 'fermata')),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.toneturn_streak_cover enable row level security;
revoke all on public.toneturn_streak_cover from anon, authenticated;

create or replace function public.toneturn_report_streak_cover(p_days jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  d jsonb;
begin
  if me is null then raise exception 'sign in first'; end if;
  if jsonb_typeof(p_days) <> 'array' or jsonb_array_length(p_days) > 400 then raise exception 'bad days'; end if;
  for d in select * from jsonb_array_elements(p_days) loop
    begin                                                    -- one bad entry never aborts the batch
      if (d ->> 'kind') in ('rest', 'fermata') and (d ->> 'day') ~ '^\d{4}-\d{2}-\d{2}$'
         and to_char(to_date(d ->> 'day', 'YYYY-MM-DD'), 'YYYY-MM-DD') = d ->> 'day'
         and (d ->> 'day')::date between current_date - 400
             and current_date + (case when d ->> 'kind' = 'rest' then 7 else 1 end) then
        insert into public.toneturn_streak_cover (user_id, day, kind) values (me, (d ->> 'day')::date, d ->> 'kind')
        on conflict (user_id, day) do nothing;
      end if;
    exception when others then null;
    end;
  end loop;
end $$;
revoke execute on function public.toneturn_report_streak_cover(jsonb) from public, anon;
grant execute on function public.toneturn_report_streak_cover(jsonb) to authenticated;

-- §3.5: TV's server streak-day rule (every row but `reward`; owner 2026-12-01), the daily challenge, the reported
-- dev[id].practised snapshot days and the old-client `practised`. Never a freeze or repair day. Internal.
create or replace function public.toneturn_practised_on(p_user uuid, p_day date, p_tz text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.toneturn_lesson_results r
                 where r.user_id = p_user and (r.completed_at at time zone p_tz)::date = p_day
                   and public.toneturn_result_kind(r.session_id, r.lesson_id) <> 'reward')
      or exists (select 1 from public.toneturn_daily_results x where x.user_id = p_user and x.day = p_day)
      or exists (select 1 from public.toneturn_progress_snapshots s,
                        jsonb_each(case when jsonb_typeof(s.data -> 'dev') = 'object' then s.data -> 'dev' else '{}'::jsonb end) d
                 where s.user_id = p_user and s.day = p_day and d.value ->> 'practised' = 'true')
      or exists (select 1 from public.toneturn_progress_snapshots s
                 where s.user_id = p_user and s.day = p_day and s.data ->> 'practised' = 'true');
$$;
revoke execute on function public.toneturn_practised_on(uuid, date, text) from public, anon, authenticated;

-- internal. One partner-day's state (§2.5's one principle). The report inputs are read once per partner by the caller
-- from toneturn_shown_streak (null when no entry qualifies or cur = 0).
create or replace function public.toneturn_day_state(p_user uuid, p_day date, p_tz text, p_today date,
  p_run_from date, p_alive_through date, p_pending_through date)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.toneturn_practised_on(p_user, p_day, p_tz)
      or exists (select 1 from public.toneturn_streak_days s where s.user_id = p_user and s.day = p_day)
      or exists (select 1 from public.toneturn_streak_cover c where c.user_id = p_user and c.day = p_day)
      then 'alive'
    when p_run_from is not null and p_day >= p_run_from and p_day <= p_alive_through then 'alive'
    when p_day >= p_today then 'pending'                      -- not over for this partner yet (round 4 M2)
    when p_run_from is not null and p_day >= p_run_from and p_day > p_alive_through
         and p_day <= p_pending_through then 'pending'
    else 'broken' end;
$$;
revoke execute on function public.toneturn_day_state(uuid, date, text, date, date, date, date) from public, anon, authenticated;

-- ================================================================ 2. §3.1 friends list and friend card

drop function if exists public.toneturn_friends();
create function public.toneturn_friends()
returns table (
  user_id uuid, name text, relation text, share text, since timestamptz,
  week_xp integer, total_xp integer, streak integer, best_melody integer, best_rhythm integer, duets integer,
  country text, avatar_icon text, avatar_color text, has_photo boolean, course_levels jsonb, pins jsonb,
  -- served as null for one release, removed in S3 (§6):
  lessons_done integer, last_active timestamptz, rating integer, rating_provisional boolean)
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
                          where not (e.value ->> 'b' ~ '^(P[0-9]{2}|S02|F[0-9]{2})(:|$)')) end,   -- effort pins: P, S02, every F (round 2 minor 3)
    null::int, null::timestamptz, null::int, null::boolean
  from g;
$$;
revoke execute on function public.toneturn_friends() from public, anon;
grant execute on function public.toneturn_friends() to authenticated;

-- ================================================================ 3. §3.2 league
-- The live 20261230000000 body with two changes: a new player starts at tier 1 (PM step 4, no rating read; `r` goes)
-- and a blocked member is "Player" (the row is kept). Unknown age stays "Player" (live since 20261230).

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
        t := 1;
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
      select jsonb_agg(jsonb_build_object(
        'name', case when x.user_id = me then public.toneturn_public_name(me)
                     when public.toneturn_blocked_either(me, x.user_id)
                       or p.birth_year is null
                       or public.toneturn_is_young(x.user_id)
                       or public.toneturn_privacy(x.user_id, 'onBoards') = 'anonymous' then 'Player'
                     else public.toneturn_public_name(x.user_id) end,
        'xp', x.xp, 'me', x.user_id = me) order by x.xp desc, x.joined_at)
      from (
        select l.user_id, l.joined_at, public.toneturn_week_xp(l.user_id, wk) as xp
        from public.toneturn_leagues l where l.week = wk and l.tier = mine.tier and l.cohort = mine.cohort
      ) x left join public.toneturn_profiles p on p.id = x.user_id), '[]'::jsonb)
  );
end $$;
revoke execute on function public.toneturn_league() from public, anon;
grant execute on function public.toneturn_league() to authenticated;

-- ================================================================ 4. §3.4 the activity feed

-- internal (the table has no client grants; post_activity runs as the definer)
create or replace function public.toneturn_activity_payload_ok(p_kind text, p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case when jsonb_typeof(p) = 'object' then case p_kind   -- NULL never passes (round 1 M1); keys read only on objects (round 2 minor 6)
    when 'level' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['course', 'level']
      and p ->> 'course' in ('ear', 'voice', 'keys', 'guitar', 'bass', 'drums')
      and jsonb_typeof(p -> 'level') = 'number' and p ->> 'level' ~ '^[1-8]$'
      and not (p ->> 'course' = 'voice' and (p ->> 'level')::int > 7)
    when 'standard' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['course', 'first', 'id']
      and p ->> 'course' in ('ear', 'voice', 'keys', 'guitar', 'bass', 'drums')
      and p ->> 'id' ~ '^[a-z0-9-]{1,40}$' and p ->> 'first' in ('0', '1')
    when 'badge' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['id', 'tier']
      and ((p ->> 'id' ~ '^P0[1-5]$' and p ->> 'tier' in ('3', '4'))
           or (p ->> 'id' ~ '^tech:g-[a-z0-9:-]{1,40}$' and jsonb_typeof(p -> 'tier') = 'null'))
    when 'streak' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['n']
      and p ->> 'n' in ('7', '14', '30', '50', '100', '200', '365')
    when 'quest' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['week']
      and p ->> 'week' ~ '^\d{4}-\d{2}-\d{2}$'
    when 'phrase' then
      (select coalesce(array_agg(k order by k), '{}'::text[]) from jsonb_object_keys(p) k) = array['bpm', 'inst']
      and p ->> 'bpm' ~ '^[0-9]{2,3}$' and p ->> 'inst' ~ '^[a-z]{2,12}$'
    else false end else false end, false);
$$;
revoke execute on function public.toneturn_activity_payload_ok(text, jsonb) from public, anon, authenticated;

-- census first (§6; see the header): rows of the retired kinds and v1 payloads go, with their cheers (FK cascade)
delete from public.toneturn_activity a where not public.toneturn_activity_payload_ok(a.kind, a.payload);
alter table public.toneturn_activity drop constraint if exists toneturn_activity_kind_check;
alter table public.toneturn_activity add constraint toneturn_activity_kind_check
  check (kind in ('level', 'standard', 'badge', 'streak', 'quest', 'phrase'));
-- the live toneturn_activity_payload_check (length(payload::text) <= 1000) stays as it is (round 1 minor 1)
alter table public.toneturn_activity drop constraint if exists toneturn_activity_payload_shape;
alter table public.toneturn_activity add constraint toneturn_activity_payload_shape
  check (public.toneturn_activity_payload_ok(kind, payload));

create or replace function public.toneturn_post_activity(p_kind text, p_payload jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  lvl text;
  v_id bigint;
begin
  if me is null then raise exception 'not signed in'; end if;
  if public.toneturn_is_young(me) then raise exception 'young player'; end if;
  if coalesce((select p.privacy ->> 'feed' from public.toneturn_profiles p where p.id = me), 'true') = 'false' then raise exception 'feed off'; end if;
  lvl := public.toneturn_share_level(me);
  if lvl = 'nothing' then raise exception 'sharing off'; end if;
  if (p_kind in ('streak', 'quest') or (p_kind = 'badge' and p_payload ->> 'id' ~ '^P')) and lvl <> 'activity' then
    raise exception 'sharing levels only';
  end if;
  if not public.toneturn_activity_payload_ok(p_kind, p_payload) then raise exception 'bad payload'; end if;
  select a.id into v_id from public.toneturn_activity a
  where a.user_id = me and a.kind = p_kind and a.payload = p_payload and a.created_at > now() - interval '14 days' limit 1;
  if v_id is not null then return v_id; end if;
  if (select count(*) from public.toneturn_activity where user_id = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many posts today';
  end if;
  insert into public.toneturn_activity (user_id, kind, payload) values (me, p_kind, p_payload) returning toneturn_activity.id into v_id;
  return v_id;
end $$;
revoke execute on function public.toneturn_post_activity(text, jsonb) from public, anon;
grant execute on function public.toneturn_post_activity(text, jsonb) to authenticated;

-- The read-time share rule, with the poster's own rows outermost (round 1 minor 2): a poster who lowers their sharing
-- hides the matching rows at once.
create or replace function public.toneturn_friends_activity()
returns table (id bigint, user_id uuid, nickname text, country text, avatar_icon text, avatar_color text, kind text,
  payload jsonb, created_at timestamptz, cheers integer, mine boolean)
language sql stable security definer set search_path = '' as $$
  select a.id, a.user_id, public.toneturn_public_name(a.user_id), p.country, p.avatar_icon, p.avatar_color, a.kind, a.payload, a.created_at,
    (select count(*)::int from public.toneturn_cheers c where c.activity_id = a.id),
    exists (select 1 from public.toneturn_cheers c where c.activity_id = a.id and c.from_user = auth.uid())
  from public.toneturn_activity a
  join public.toneturn_profiles p on p.id = a.user_id
  where a.created_at > now() - interval '14 days'
    and not public.toneturn_is_young(auth.uid())
    and coalesce(p.privacy ->> 'feed', 'true') <> 'false'
    and (a.user_id = auth.uid() or (public.toneturn_are_friends(auth.uid(), a.user_id) and not public.toneturn_blocked_either(auth.uid(), a.user_id)))
    and (a.user_id = auth.uid()
         or (public.toneturn_share_level(a.user_id) <> 'nothing'
             and (a.kind in ('level', 'standard', 'phrase')
                  or (a.kind = 'badge' and a.payload ->> 'id' !~ '^P')
                  or public.toneturn_share_level(a.user_id) = 'activity')))
  order by a.created_at desc
  limit 60;
$$;
revoke execute on function public.toneturn_friends_activity() from public, anon;
grant execute on function public.toneturn_friends_activity() to authenticated;

create or replace function public.toneturn_cheer(p_activity bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  owner uuid;
  k text;
  pl jsonb;
  lvl text;
begin
  select a.user_id, a.kind, a.payload into owner, k, pl from public.toneturn_activity a where a.id = p_activity;
  if owner is null or me is null or owner = me then raise exception 'bad request'; end if;
  if public.toneturn_is_young(me) then raise exception 'young player'; end if;
  if not public.toneturn_are_friends(me, owner) or public.toneturn_blocked_either(me, owner) then raise exception 'not friends'; end if;
  lvl := public.toneturn_share_level(owner);                -- a hidden post cannot be cheered (the read rule)
  if lvl = 'nothing' or not (k in ('level', 'standard', 'phrase') or (k = 'badge' and pl ->> 'id' !~ '^P') or lvl = 'activity') then
    raise exception 'bad request';
  end if;
  insert into public.toneturn_cheers (activity_id, from_user) values (p_activity, me) on conflict do nothing;
end $$;
revoke execute on function public.toneturn_cheer(bigint) from public, anon;
grant execute on function public.toneturn_cheer(bigint) to authenticated;

-- ================================================================ 5. §3.6 duets (C6: "kept together")

drop function if exists public.toneturn_duets_view();
create function public.toneturn_duets_view()
returns table (friend uuid, name text, status text, invited_by_me boolean, expired boolean,
  streak integer, best integer, me_today boolean, them_today boolean, kept_today boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  my_tz text;
  their_tz text;
  today date;
  their_today date;
  d record;
  v_day date;
  n integer;
  steps integer;
  since date;
  other uuid;
  tog_today boolean;
  my_rf date; my_at date; my_pt date;
  th_rf date; th_at date; th_pt date;
  ms text;
  ts text;
begin
  if me is null then return; end if;
  select coalesce(nullif(p.tz, ''), 'UTC') into my_tz from public.toneturn_profiles p where p.id = me;
  my_tz := coalesce(my_tz, 'UTC');
  today := (now() at time zone my_tz)::date;
  select s.run_from, s.alive_through, s.pending_through into my_rf, my_at, my_pt from public.toneturn_shown_streak(me) s;
  for d in
    select x.* from public.toneturn_duets x
    where me in (x.a, x.b) and x.status in ('pending', 'active')
    order by x.created_at
  loop
    other := case when d.a = me then d.b else d.a end;
    if public.toneturn_blocked_either(me, other) or not public.toneturn_are_friends(me, other) then continue; end if;
    select coalesce(nullif(p.tz, ''), 'UTC') into their_tz from public.toneturn_profiles p where p.id = other;
    their_tz := coalesce(their_tz, 'UTC');
    their_today := (now() at time zone their_tz)::date;
    friend := other;
    name := public.toneturn_public_name(other);
    status := d.status;
    invited_by_me := d.invited_by = me;
    expired := d.status = 'pending' and d.created_at < now() - interval '7 days';
    tog_today := exists (select 1 from public.toneturn_duet_days x where x.a = d.a and x.b = d.b and x.day = today);
    me_today := tog_today or public.toneturn_practised_on(me, today, my_tz);
    them_today := tog_today or public.toneturn_practised_on(other, their_today, their_tz);
    kept_today := tog_today or (me_today and them_today);   -- today counts only when both practised (round 3 minor 4)
    n := 0;
    if d.status = 'active' then
      select s.run_from, s.alive_through, s.pending_through into th_rf, th_at, th_pt from public.toneturn_shown_streak(other) s;
      since := least((d.created_at at time zone my_tz)::date, coalesce(d.started_day, today));
      v_day := case when kept_today then today else today - 1 end;
      steps := 0;
      -- §2.5: alive counts, pending skips, broken stops; a together day always counts
      while v_day >= since and steps < 1000 loop
        steps := steps + 1;
        if exists (select 1 from public.toneturn_duet_days x where x.a = d.a and x.b = d.b and x.day = v_day) then
          n := n + 1;
        else
          ms := public.toneturn_day_state(me, v_day, my_tz, today, my_rf, my_at, my_pt);
          ts := public.toneturn_day_state(other, v_day, their_tz, their_today, th_rf, th_at, th_pt);
          if ms = 'broken' or ts = 'broken' then exit; end if;
          if ms = 'alive' and ts = 'alive' then n := n + 1; end if;
        end if;
        v_day := v_day - 1;
      end loop;
    end if;
    streak := n;
    best := greatest(d.best, n);                             -- alive days only; the view never writes best
    return next;
  end loop;
end $$;
revoke execute on function public.toneturn_duets_view() from public, anon;
grant execute on function public.toneturn_duets_view() to authenticated;

-- ================================================================ 6. §3.7 nudges

alter table public.toneturn_nudges drop constraint if exists toneturn_nudges_message_check;
delete from public.toneturn_nudges where message not in ('practise', 'duet');   -- census first (live: 0 rows)
alter table public.toneturn_nudges add constraint toneturn_nudges_message_check check (message in ('practise', 'duet'));

create or replace function public.toneturn_nudge(p_friend uuid, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  their_tz text;
  their_day date;
begin
  if p_message is null or p_message not in ('practise', 'duet') then raise exception 'bad message'; end if;
  if me is null or p_friend = me then raise exception 'bad request'; end if;
  if not public.toneturn_are_friends(me, p_friend) or public.toneturn_blocked_either(me, p_friend) then raise exception 'not friends'; end if;
  if public.toneturn_privacy(p_friend, 'nudges') = 'none' then raise exception 'nudges off'; end if;
  select tz into their_tz from public.toneturn_profiles where id = p_friend;
  their_day := (now() at time zone coalesce(nullif(their_tz, ''), 'UTC'))::date;
  if public.toneturn_practised_on(p_friend, their_day, coalesce(nullif(their_tz, ''), 'UTC')) then raise exception 'already practised'; end if;
  if p_message = 'duet' and not exists (select 1 from public.toneturn_duets where a = least(me, p_friend) and b = greatest(me, p_friend) and status = 'active') then
    raise exception 'no duet';
  end if;
  insert into public.toneturn_nudges (from_user, to_user, day, message) values (me, p_friend, their_day, p_message);
end $$;
revoke execute on function public.toneturn_nudge(uuid, text) from public, anon;
grant execute on function public.toneturn_nudge(uuid, text) to authenticated;

-- ================================================================ 7. §3.8 rooms and Ear Bingo

-- internal. The server names each player (D12); p_nick is ignored.
create or replace function public.toneturn_room_name(p_user uuid, p_room uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.toneturn_is_young(p_user) or public.toneturn_privacy(p_user, 'onBoards') = 'anonymous'
         or public.toneturn_public_name(p_user) = 'Player'
         or (select p.birth_year from public.toneturn_profiles p where p.id = p_user) is null   -- unknown age, as the league
      then 'Player ' || (1 + (select count(*) from public.toneturn_room_players rp
                              where rp.room_id = p_room and rp.nickname ~ '^Player [0-9]+$'))::text
    else public.toneturn_public_name(p_user) end;
$$;
revoke execute on function public.toneturn_room_name(uuid, uuid) from public, anon, authenticated;

alter table public.toneturn_room_players drop constraint if exists toneturn_room_players_nickname_check;
alter table public.toneturn_room_players add constraint toneturn_room_players_nickname_check check (char_length(nickname) between 1 and 20);

drop function if exists public.toneturn_room_create(text, int, bigint, text[], text);   -- legacy free-text name (round 1 M4)

alter table public.toneturn_rooms drop constraint if exists toneturn_rooms_kind_check;
alter table public.toneturn_rooms add constraint toneturn_rooms_kind_check
  check (kind in ('mixed', 'degrees', 'chords', 'intervals', 'modes', 'wrong-notes', 'truefalse', 'echo', 'beat', 'vocal-hold',
                  'jazz',                                   -- live since 20261128 (Online.tsx "Jazz harmony"; round 1 B3)
                  'bingo-chords', 'bingo-intervals', 'bingo-progressions'));
alter table public.toneturn_rooms drop constraint if exists toneturn_rooms_rounds_check;
alter table public.toneturn_rooms add constraint toneturn_rooms_rounds_check
  check ((kind not like 'bingo-%' and rounds between 3 and 20) or (kind like 'bingo-%' and rounds between 16 and 24));

create or replace function public.toneturn_room_create_v2(p_kind text, p_rounds integer, p_seed bigint, p_keys text[], p_nick text, p_window_ms integer, p_host_screen boolean)
returns table (id uuid, code text) language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_rooms;
begin
  if me is null then raise exception 'sign in first'; end if;
  if coalesce(array_length(p_keys, 1), 0) <> p_rounds then raise exception 'answer key does not match rounds'; end if;
  if (select count(*) from public.toneturn_rooms x where x.host = me and x.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many rooms';
  end if;
  delete from public.toneturn_rooms x where x.created_at < now() - interval '1 day';
  insert into public.toneturn_rooms (code, host, kind, rounds, seed, players, window_ms, host_screen)
  values (public.toneturn_room_code(), me, p_kind, p_rounds, p_seed, case when p_host_screen then 0 else 1 end,
          greatest(3000, least(60000, coalesce(p_window_ms, 10000))), coalesce(p_host_screen, false))
  returning * into r;
  insert into public.toneturn_room_keys (room_id, round, answer)
  select r.id, k.ord - 1, k.a from unnest(p_keys) with ordinality as k(a, ord);
  insert into public.toneturn_room_players (room_id, user_id, nickname, spectator)
  values (r.id, me, public.toneturn_room_name(me, r.id), coalesce(p_host_screen, false));   -- p_nick ignored (D12)
  return query select r.id, r.code;
end $$;
revoke execute on function public.toneturn_room_create_v2(text, integer, bigint, text[], text, integer, boolean) from public, anon;
grant execute on function public.toneturn_room_create_v2(text, integer, bigint, text[], text, integer, boolean) to authenticated;

create or replace function public.toneturn_room_join(p_code text, p_nick text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_rooms;
begin
  if me is null then raise exception 'sign in first'; end if;
  select * into r from public.toneturn_rooms x where x.code = upper(btrim(p_code)) and x.created_at > now() - interval '6 hours' for update;
  if r.id is null then raise exception 'room not found'; end if;
  if exists (select 1 from public.toneturn_room_players p where p.room_id = r.id and p.user_id = me) then
    return r.id;                                             -- rejoin keeps the stored name (round 1 minor 6)
  end if;
  if exists (select 1 from public.toneturn_room_players p where p.room_id = r.id and public.toneturn_blocked_either(me, p.user_id)) then
    raise exception 'room not found';
  end if;
  if r.state <> 'lobby' then raise exception 'game already started'; end if;
  if r.players >= 20 then raise exception 'room is full'; end if;
  insert into public.toneturn_room_players (room_id, user_id, nickname) values (r.id, me, public.toneturn_room_name(me, r.id));
  update public.toneturn_rooms x set players = x.players + 1 where x.id = r.id;
  return r.id;
end $$;
revoke execute on function public.toneturn_room_join(text, text) from public, anon;
grant execute on function public.toneturn_room_join(text, text) to authenticated;

create table if not exists public.toneturn_bingo_claims (
  room_id uuid not null references public.toneturn_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  marks text not null check (marks ~ '^([0-9]|1[0-5])(,([0-9]|1[0-5])){3,15}$'),
  called int not null,
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.toneturn_bingo_claims enable row level security;
revoke all on public.toneturn_bingo_claims from anon, authenticated;

create or replace function public.toneturn_bingo_claim(p_room uuid, p_marks text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_rooms;
begin
  if not public.toneturn_is_room_member(p_room) then raise exception 'not in this room'; end if;
  if exists (select 1 from public.toneturn_room_players p where p.room_id = p_room and p.user_id = me and p.spectator) then
    raise exception 'spectator';
  end if;
  select * into r from public.toneturn_rooms x where x.id = p_room;
  if r.kind not like 'bingo-%' or r.state = 'lobby' then raise exception 'no bingo here'; end if;
  if coalesce(p_marks, '') !~ '^([0-9]|1[0-5])(,([0-9]|1[0-5])){3,15}$' then raise exception 'bad claim'; end if;
  insert into public.toneturn_bingo_claims (room_id, user_id, marks, called)
  values (p_room, me, p_marks, r.round + 1)
  on conflict (room_id, user_id) do nothing;
  if not found then raise exception 'already claimed'; end if;
  return r.round + 1;
end $$;
revoke execute on function public.toneturn_bingo_claim(uuid, text) from public, anon;
grant execute on function public.toneturn_bingo_claim(uuid, text) to authenticated;

-- room_state: players[*].rating / rating_provisional are null (PM step 7; both keys go in S3); Bingo rooms gain claims.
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
        'rating', null, 'rating_provisional', null,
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

-- room_answer: the 20261117 body plus one line — nothing for a Bingo room ever counts toward `answered` or closes a
-- round (claims have their own path, round 1 M7).
create or replace function public.toneturn_room_answer(p_room uuid, p_round integer, p_answer text, p_time_ms integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_rooms;
  k text;
  ok boolean;
  streak int := 0;
  pts int := 0;
  f numeric;
  vs int;
begin
  if not public.toneturn_is_room_member(p_room) then raise exception 'not in this room'; end if;
  if exists (select 1 from public.toneturn_room_players p where p.room_id = p_room and p.user_id = me and p.spectator) then return; end if;
  select * into r from public.toneturn_rooms x where x.id = p_room for update;
  if r.kind like 'bingo-%' then return; end if;
  if not r.round_open or r.round <> p_round then return; end if;
  if exists (select 1 from public.toneturn_room_answers a where a.room_id = p_room and a.round = p_round and a.user_id = me) then return; end if;
  select answer into k from public.toneturn_room_keys where room_id = p_room and round = p_round;
  if r.kind = 'vocal-hold' then
    -- "v:<score 0..100>" measured on the singer's device; a pass is 60 or more.
    vs := case when p_answer ~ '^v:[0-9]{1,3}$' then least(100, substring(p_answer from 3)::int) else null end;
    ok := vs is not null and vs >= 60
          and p_time_ms is not null and p_time_ms between 150 and r.window_ms
          and now() <= r.round_started_at + make_interval(secs => (r.window_ms + 18000) / 1000.0);
    pts := case when vs is not null and p_time_ms between 150 and r.window_ms then vs * 10 else 0 end;
  else
    ok := p_answer is not null and p_answer = k
          and p_time_ms is not null and p_time_ms between 150 and r.window_ms
          and now() <= r.round_started_at + make_interval(secs => (r.window_ms + 18000) / 1000.0);
    if ok then
      while streak < p_round and exists (
        select 1 from public.toneturn_room_answers a
        where a.room_id = p_room and a.user_id = me and a.round = p_round - streak - 1 and a.correct
      ) loop
        streak := streak + 1;
      end loop;
      f := greatest(0, least(1, 1 - p_time_ms::numeric / r.window_ms));
      pts := round(1000 * (0.5 + 0.5 * f) * least(1.5, 1 + 0.1 * streak));
    end if;
  end if;
  insert into public.toneturn_room_answers (room_id, round, user_id, answer, time_ms, correct, points)
  values (p_room, p_round, me, left(p_answer, 40), p_time_ms, ok, pts);
  update public.toneturn_rooms x set answered = x.answered + 1 where x.id = p_room;
  if r.answered + 1 >= r.players then
    update public.toneturn_rooms x
    set round_open = false, round_closed_at = now(), state = case when p_round >= r.rounds - 1 then 'over' else 'playing' end
    where x.id = p_room;
  end if;
end $$;
revoke execute on function public.toneturn_room_answer(uuid, integer, text, integer) from public, anon;
grant execute on function public.toneturn_room_answer(uuid, integer, text, integer) to authenticated;

-- ================================================================ 8. §3.9 the class board (C5)

alter table public.toneturn_class_members add column if not exists board_self_hidden boolean not null default false;

create or replace function public.toneturn_class_hide_me(p_class uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.toneturn_class_members m set board_self_hidden = coalesce(p_on, false)
  where m.class_id = p_class and m.user_id = (select auth.uid());
  if not found then raise exception 'class not found'; end if;
end $$;
revoke execute on function public.toneturn_class_hide_me(uuid, boolean) from public, anon;
grant execute on function public.toneturn_class_hide_me(uuid, boolean) to authenticated;

-- internal. The one class-week formula, used by class_board and class_settings (round 2 minor 7).
create or replace function public.toneturn_class_week(p_class uuid)
returns table (ws date, we date, ends_at timestamptz) language sql stable security definer set search_path = '' as $$
  with c as (select coalesce(x.week_tz, 'UTC') as tz, coalesce(x.week_start, 1) as w from public.toneturn_classes x where x.id = p_class),
       t as (select (now() at time zone (select tz from c))::date as d)
  select s.ws, s.ws + 6, ((s.ws + 7)::timestamp at time zone (select tz from c))
  from (select (select d from t) - ((extract(dow from (select d from t))::int - (select w from c) + 7) % 7) as ws) s;
$$;
revoke execute on function public.toneturn_class_week(uuid) from public, anon, authenticated;

-- Ordered by practice days, then clean takes, then minutes (never minutes alone); a member sees only the ±2 window
-- around themself, with no position numbers; self-hidden and young students never appear in another member's rows
-- (still counted in the goal); the teacher sees every row with `self_hidden`.
create or replace function public.toneturn_class_board(p_class uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  c public.toneturn_classes;
  v_ws date;
  v_we date;
  v_ends timestamptz;
  g public.toneturn_class_goals;
  teacher boolean;
  hid boolean;
  me_hidden boolean := false;
  v_all jsonb;
  v_rows jsonb;
begin
  select * into c from public.toneturn_classes x where x.id = p_class;
  if c.id is null or me is null then raise exception 'class not found'; end if;
  teacher := c.teacher = me;
  if not teacher then
    select m.board_self_hidden into me_hidden from public.toneturn_class_members m where m.class_id = p_class and m.user_id = me;
    if not found then raise exception 'class not found'; end if;
  end if;
  select w.ws, w.we, w.ends_at into v_ws, v_we, v_ends from public.toneturn_class_week(p_class) w;
  hid := c.board_hidden or c.kind = 'studio';
  select * into g from public.toneturn_class_goals x where x.class_id = p_class and x.week <= v_we order by x.week desc limit 1;

  -- every member with a floor, measured once over [greatest(ws, floor), we] in the student's own zone
  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', b.user_id, 'shid', b.shid,
           'name', case when teacher then public.toneturn_student_name(me, b.user_id)
                        when b.user_id = me then public.toneturn_public_name(b.user_id)
                        when public.toneturn_privacy(b.user_id, 'onBoards') = 'anonymous' then 'Player'
                        else public.toneturn_public_name(b.user_id) end,
           'days', public.toneturn_week_measure(b.user_id, b.f, v_we, 'days', b.tz),
           'clean', public.toneturn_week_measure(b.user_id, b.f, v_we, 'clean', b.tz),
           'minutes', public.toneturn_week_measure(b.user_id, b.f, v_we, 'minutes', b.tz))), '[]'::jsonb)
    into v_all
  from (
    select m.user_id, m.board_self_hidden or public.toneturn_is_young(m.user_id) as shid,
           greatest(v_ws, fl.f) as f, coalesce(nullif(pr.tz, ''), 'UTC') as tz
    from public.toneturn_class_members m
    cross join lateral (select public.toneturn_class_floor(p_class, m.user_id) as f) fl
    left join public.toneturn_profiles pr on pr.id = m.user_id
    where m.class_id = p_class and fl.f is not null
  ) b;

  if teacher then
    select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'minutes', t.minutes, 'clean', t.clean, 'days', t.days,
                                                 'me', false, 'self_hidden', t.shid)
                              order by t.days desc, t.clean desc, t.minutes desc, t.name), '[]'::jsonb)
      into v_rows
      from jsonb_to_recordset(v_all) as t(user_id uuid, shid boolean, name text, days int, clean int, minutes int);
  elsif hid or me_hidden then
    select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'minutes', t.minutes, 'clean', t.clean, 'days', t.days, 'me', true)), '[]'::jsonb)
      into v_rows
      from jsonb_to_recordset(v_all) as t(user_id uuid, shid boolean, name text, days int, clean int, minutes int)
      where t.user_id = me;
  else
    with o as (
      select t.*, row_number() over (order by t.days desc, t.clean desc, t.minutes desc, t.name, t.user_id) as pos
      from jsonb_to_recordset(v_all) as t(user_id uuid, shid boolean, name text, days int, clean int, minutes int)
      where not t.shid or t.user_id = me
    )
    select coalesce(jsonb_agg(jsonb_build_object('name', o.name, 'minutes', o.minutes, 'clean', o.clean, 'days', o.days, 'me', o.user_id = me)
                              order by o.pos), '[]'::jsonb)
      into v_rows
      from o
      where o.pos between (select x.pos from o x where x.user_id = me) - 2 and (select x.pos from o x where x.user_id = me) + 2;
  end if;

  return jsonb_build_object(
    'hidden', hid, 'teacher', teacher, 'kind', c.kind, 'week', v_ws, 'ends_at', v_ends,
    -- the goal: an aggregate with no names over every floored member (self-hidden and young included); null in a studio
    'goal', case when g.class_id is null or (c.kind = 'studio' and not teacher) then null
                 else jsonb_build_object('metric', g.metric, 'target', g.target,
                   'progress', (select coalesce(sum(case when g.metric = 'clean' then (e ->> 'clean')::int else (e ->> 'minutes')::int end), 0)::int
                                from jsonb_array_elements(v_all) e)) end,
    'hidden_me', case when teacher then false else coalesce(me_hidden, false) end,
    'rows', v_rows);
end $$;
revoke execute on function public.toneturn_class_board(uuid) from public, anon;
grant execute on function public.toneturn_class_board(uuid) to authenticated;

create or replace function public.toneturn_class_settings(p_class uuid, p_hidden boolean default null, p_metric text default null, p_target integer default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  wk date := (select w.ws from public.toneturn_class_week(p_class) w);   -- the class week start, not the UTC Monday (round 1 M6)
  k text;
begin
  select x.kind into k from public.toneturn_classes x where x.id = p_class and x.teacher = (select auth.uid());
  if k is null then raise exception 'teachers only'; end if;
  if p_hidden is not null then update public.toneturn_classes x set board_hidden = p_hidden or k = 'studio' where x.id = p_class; end if;
  if p_target is not null then
    if p_target = 0 then
      delete from public.toneturn_class_goals x where x.class_id = p_class;
    else
      if coalesce(p_metric, '') not in ('minutes', 'clean') then raise exception 'bad metric'; end if;
      insert into public.toneturn_class_goals (class_id, week, metric, target) values (p_class, wk, p_metric, greatest(10, least(100000, p_target)))
      on conflict (class_id, week) do update set metric = excluded.metric, target = excluded.target;
    end if;
  end if;
end $$;
revoke execute on function public.toneturn_class_settings(uuid, boolean, text, integer) from public, anon;
grant execute on function public.toneturn_class_settings(uuid, boolean, text, integer) to authenticated;

-- once: re-key current-week goals stored under the UTC Monday to the class week start (a goal already keyed by ws wins)
update public.toneturn_class_goals g set week = w.ws
from public.toneturn_classes c, lateral public.toneturn_class_week(c.id) w
where g.class_id = c.id and g.week = date_trunc('week', now() at time zone 'utc')::date and g.week <> w.ws
  and not exists (select 1 from public.toneturn_class_goals g2 where g2.class_id = g.class_id and g2.week = w.ws);

-- ================================================================ 9. §3.10 the friend quest (UTC week, D10)

create or replace function public.toneturn_quest_view()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  wk date := date_trunc('week', now() at time zone 'utc')::date;
  q public.toneturn_friend_quests;
  other uuid;
begin
  if me is null then return null; end if;
  select * into q from public.toneturn_friend_quests x where x.week = wk and me in (x.a, x.b) limit 1;
  if q.a is null then return null; end if;
  other := case when q.a = me then q.b else q.a end;
  if public.toneturn_blocked_either(me, other) or not public.toneturn_are_friends(me, other) then return null; end if;
  return jsonb_build_object('friend', other, 'name', public.toneturn_public_name(other), 'metric', q.metric, 'target', q.target,
    'status', q.status, 'invited_by_me', q.invited_by = me, 'week', wk, 'ends_at', (wk + 7)::timestamptz,
    'mine', public.toneturn_week_measure(me, wk, wk + 6, q.metric, 'UTC'),
    'theirs', public.toneturn_week_measure(other, wk, wk + 6, q.metric, 'UTC'));
end $$;
revoke execute on function public.toneturn_quest_view() from public, anon;
grant execute on function public.toneturn_quest_view() to authenticated;

-- ================================================================ 10. §3.11 duel names

-- internal. The name a viewer sees for another player outside the friends list (D15).
create or replace function public.toneturn_name_for(p_viewer uuid, p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when p_user = p_viewer then public.toneturn_public_name(p_user)
    when public.toneturn_blocked_either(p_viewer, p_user) then 'Player'
    when public.toneturn_are_friends(p_viewer, p_user) then public.toneturn_public_name(p_user)
    when (select p.birth_year from public.toneturn_profiles p where p.id = p_user) is null
      or public.toneturn_is_young(p_user)
      or public.toneturn_privacy(p_user, 'onBoards') = 'anonymous' then 'Player'
    else public.toneturn_public_name(p_user) end;
$$;
revoke execute on function public.toneturn_name_for(uuid, uuid) from public, anon, authenticated;

create or replace function public.toneturn_duels_mine()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', d.id, 'kind', d.kind, 'seed', d.seed, 'rounds', d.rounds, 'created_at', d.created_at,
    'i_challenged', d.challenger = auth.uid(),
    'other', public.toneturn_name_for(auth.uid(), case when d.challenger = auth.uid() then d.opponent else d.challenger end),
    'other_id', case when d.challenger = auth.uid() then d.opponent else d.challenger end,
    'my_points', case when d.challenger = auth.uid() then d.challenger_points else d.opponent_points end,
    'their_points', case when (case when d.challenger = auth.uid() then d.challenger_points else d.opponent_points end) is null then null
                         else case when d.challenger = auth.uid() then d.opponent_points else d.challenger_points end end
  ) order by d.created_at desc), '[]'::jsonb)
  from (select * from public.toneturn_duels x where auth.uid() in (x.challenger, x.opponent)
          and not public.toneturn_blocked_either(x.challenger, x.opponent)
        order by x.created_at desc limit 30) d;
$$;
revoke execute on function public.toneturn_duels_mine() from public, anon;
grant execute on function public.toneturn_duels_mine() to authenticated;

-- trigger: the push names the sender as the receiver may see them (never display_name)
create or replace function public.toneturn_duel_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_from uuid;
  v_to uuid;
  v_name text;
begin
  -- The challenger finished their round (the opponent has not played yet): invite the opponent.
  if new.challenger_points is not null and old.challenger_points is null and new.opponent_points is null then
    v_name := public.toneturn_name_for(new.opponent, new.challenger);
    insert into public.toneturn_push_queue (user_id, kind, data)
    values (new.opponent, 'duel_new', jsonb_build_object('from', coalesce(v_name, ''), 'duel', new.id));
  -- Both have played now: tell the one who played first.
  elsif new.challenger_points is not null and new.opponent_points is not null
        and (old.challenger_points is null or old.opponent_points is null) then
    if old.opponent_points is null then
      v_to := new.challenger; v_from := new.opponent;
    else
      v_to := new.opponent; v_from := new.challenger;
    end if;
    v_name := public.toneturn_name_for(v_to, v_from);
    insert into public.toneturn_push_queue (user_id, kind, data)
    values (v_to, 'duel_done', jsonb_build_object(
      'from', coalesce(v_name, ''),
      'duel', new.id,
      'mine', case when v_to = new.challenger then new.challenger_points else new.opponent_points end,
      'theirs', case when v_to = new.challenger then new.opponent_points else new.challenger_points end));
  else
    return new;
  end if;
  -- Send now (best effort; the hourly run is the fallback).
  begin
    perform net.http_post(
      url := 'https://jgmahngenrpqnvbvpztf.supabase.co/functions/v1/toneturn-streak-reminder',
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'x-cron-secret', (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'toneturn_cron_secret')),
      body := '{"queue": true}'::jsonb);
  exception when others then null;
  end;
  return new;
end $$;

-- ================================================================ 11. the 3-argument week measure goes (§6 row 4)
-- Its last callers (class_board, quest_view) now call the 5-argument form.
drop function if exists public.toneturn_week_measure(uuid, date, text);
