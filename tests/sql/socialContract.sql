-- SPEC-SOCIAL v2.7 §7 server fixtures for S1 (20270103000000_toneturn_social_v2.sql). DRY RUN ONLY:
--   begin;
--   \i supabase/migrations/20270102000000_toneturn_teacher_view_0.sql     -- if not applied yet
--   \i supabase/migrations/20270103000000_toneturn_social_v2.sql
--   \i tests/sql/socialContract.sql
--   rollback;
-- Every check is an `assert` (plpgsql.check_asserts is on by default); the first failure aborts with its fixture name.
-- Fixture users are created inside the transaction and vanish with the rollback. Run as the migration role (postgres).

-- ---------------------------------------------------------------- fixture users
-- A adult (viewer), B adult at 'levels', C adult at 'nothing', D adult default ('activity'), Y young (2016), U no year,
-- N adult anonymous on boards, X adult stranger.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'fx-a@example.invalid'),
  ('00000000-0000-4000-8000-0000000000b1', 'fx-b@example.invalid'),
  ('00000000-0000-4000-8000-0000000000c1', 'fx-c@example.invalid'),
  ('00000000-0000-4000-8000-0000000000d1', 'fx-d@example.invalid'),
  ('00000000-0000-4000-8000-0000000000e1', 'fx-y@example.invalid'),
  ('00000000-0000-4000-8000-0000000000f1', 'fx-u@example.invalid'),
  ('00000000-0000-4000-8000-0000000000a2', 'fx-n@example.invalid'),
  ('00000000-0000-4000-8000-0000000000a3', 'fx-x@example.invalid');
insert into public.toneturn_profiles (id, nickname, birth_year, tz, share_stats, privacy) values
  ('00000000-0000-4000-8000-0000000000a1', 'Alto',    1990, 'Asia/Jerusalem', null, '{}'),
  ('00000000-0000-4000-8000-0000000000b1', 'Bebop',   1988, 'UTC', 'levels', '{}'),
  ('00000000-0000-4000-8000-0000000000c1', 'Cadence', 1985, 'UTC', 'nothing', '{}'),
  ('00000000-0000-4000-8000-0000000000d1', 'Dorian',  1992, 'America/Los_Angeles', null, '{}'),
  ('00000000-0000-4000-8000-0000000000e1', 'Youngster', 2016, 'UTC', 'activity', '{}'),
  ('00000000-0000-4000-8000-0000000000f1', 'Unknown', null, 'UTC', null, '{}'),
  ('00000000-0000-4000-8000-0000000000a2', 'Nameless', 1980, 'UTC', null, '{"onBoards": "anonymous"}'),
  ('00000000-0000-4000-8000-0000000000a3', 'Stranger', 1980, 'UTC', null, '{}')
on conflict (id) do update set nickname = excluded.nickname, birth_year = excluded.birth_year, tz = excluded.tz,
  share_stats = excluded.share_stats, privacy = excluded.privacy;
insert into public.toneturn_friendships (requester, addressee, status) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', 'accepted'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 'accepted'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000d1', 'accepted'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a3', 'pending');

-- ---------------------------------------------------------------- social-feed-check (pure)
do $$
begin
  assert public.toneturn_activity_payload_ok('level', '{"course":"keys","level":3}'), 'feed-check: level ok';
  assert not public.toneturn_activity_payload_ok('level', '{"course":"keys","level":"mf"}'), 'feed-check: level mf';
  assert not public.toneturn_activity_payload_ok('level', '{"course":"keys","level":0}'), 'feed-check: level 0';
  assert not public.toneturn_activity_payload_ok('level', '{"course":"keys","level":9}'), 'feed-check: level 9';
  assert not public.toneturn_activity_payload_ok('level', '{"course":"voice","level":8}'), 'feed-check: voice 8';
  assert not public.toneturn_activity_payload_ok('level', '{"course":"keys","level":3,"area":"pitch"}'), 'feed-check: area';
  assert not public.toneturn_activity_payload_ok('phrase', '{"bpm":"120","inst":"keys","grade":"A"}'), 'feed-check: phrase grade';
  assert public.toneturn_activity_payload_ok('phrase', '{"bpm":"120","inst":"keys"}'), 'feed-check: phrase ok';
  assert not public.toneturn_activity_payload_ok('badge', '{"id":"P01","tier":2}'), 'feed-check: P01 tier 2';
  assert public.toneturn_activity_payload_ok('badge', '{"id":"P01","tier":3}'), 'feed-check: P01 tier 3';
  assert public.toneturn_activity_payload_ok('badge', '{"id":"tech:g-maj-scales","tier":null}'), 'feed-check: K summit';
  assert public.toneturn_activity_payload_ok('streak', '{"n":7}'), 'feed-check: streak 7';
  assert not public.toneturn_activity_payload_ok('rank', '{"div":5,"area":"pitch"}'), 'feed-check: rank';
  assert not public.toneturn_activity_payload_ok('unit', '{}'), 'feed-check: unit';
  assert not public.toneturn_activity_payload_ok('best', '{}'), 'feed-check: best';
  assert not public.toneturn_activity_payload_ok('duet', '{}'), 'feed-check: duet';
  -- every kind: {} / null / arrays → false, never NULL, never an error
  assert (select bool_and(public.toneturn_activity_payload_ok(k, p) is false)
          from unnest(array['level','standard','badge','streak','quest','phrase']) k,
               unnest(array['{}'::jsonb, 'null'::jsonb, '[]'::jsonb, '[1]'::jsonb, null::jsonb]) p), 'feed-check: empty/null/array';
end $$;

-- ---------------------------------------------------------------- social-nudge-messages, social-room-kinds-offered (CHECKs)
do $$
declare ok boolean;
begin
  begin
    insert into public.toneturn_nudges (from_user, to_user, day, message)
    values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', current_date, 'miss');
    ok := false;
  exception when check_violation then ok := true;
  end;
  assert ok, 'nudge-messages: miss rejected by the CHECK';
  -- every room kind Online.tsx offers (jazz included) and the three Bingo kinds
  insert into public.toneturn_rooms (code, host, kind, rounds, seed)
  select 'FX' || lpad(i::text, 4, '0'), '00000000-0000-4000-8000-0000000000a1', k, case when k like 'bingo-%' then 20 else 10 end, 1
  from unnest(array['mixed','degrees','chords','intervals','modes','wrong-notes','truefalse','echo','beat','vocal-hold','jazz',
                    'bingo-chords','bingo-intervals','bingo-progressions']) with ordinality as x(k, i);
  begin
    insert into public.toneturn_rooms (code, host, kind, rounds, seed) values ('FXB025', '00000000-0000-4000-8000-0000000000a1', 'bingo-chords', 25, 1);
    ok := false;
  exception when check_violation then ok := true;
  end;
  assert ok, 'bingo-room: 25 rounds rejected';
  delete from public.toneturn_rooms where code like 'FX%';
end $$;

-- ---------------------------------------------------------------- social-practised-on-kinds
insert into public.toneturn_lesson_results (user_id, session_id, lesson_id, lesson_version, first_try, total, xp, missed, completed_at) values
  ('00000000-0000-4000-8000-0000000000b1', 's-reward', 'momentum-bonus', 1, 0, 1, 10, '[]', now() - interval '10 days'),
  ('00000000-0000-4000-8000-0000000000b1', 'log-1',    'log:keys',       1, 0, 1, 0,  '[]', now() - interval '9 days'),
  ('00000000-0000-4000-8000-0000000000b1', 'test-keys-c-1', 'placement', 1, 1, 2, 0,  '[]', now() - interval '8 days'),
  ('00000000-0000-4000-8000-0000000000b1', 'game:1',   'game-melody',    1, 3, 5, 20, '[]', now() - interval '7 days');
do $$
declare b uuid := '00000000-0000-4000-8000-0000000000b1';
begin
  assert not public.toneturn_practised_on(b, (now() - interval '10 days')::date, 'UTC'), 'practised-on: reward-only day';
  assert public.toneturn_practised_on(b, (now() - interval '9 days')::date, 'UTC'), 'practised-on: self day';
  assert public.toneturn_practised_on(b, (now() - interval '8 days')::date, 'UTC'), 'practised-on: test day';
  assert public.toneturn_practised_on(b, (now() - interval '7 days')::date, 'UTC'), 'practised-on: game day';
  insert into public.toneturn_streak_days (user_id, day, kind) values (b, (now() - interval '6 days')::date, 'freeze');
  assert not public.toneturn_practised_on(b, (now() - interval '6 days')::date, 'UTC'), 'practised-on: freeze-only day';
end $$;

-- ---------------------------------------------------------------- social-day-state (durable rows; reported dates stand-in)
do $$
declare b uuid := '00000000-0000-4000-8000-0000000000b1'; t date := (now() at time zone 'UTC')::date;
begin
  assert public.toneturn_day_state(b, t - 6, 'UTC', t, null, null, null) = 'alive', 'day-state: freeze row alive';
  assert public.toneturn_day_state(b, t - 5, 'UTC', t, null, null, null) = 'broken', 'day-state: empty day broken';
  assert public.toneturn_day_state(b, t, 'UTC', t, null, null, null) = 'pending', 'day-state: own today pending';
  assert public.toneturn_day_state(b, t - 5, 'UTC', t, t - 8, t - 4, null) = 'alive', 'day-state: in run alive';
  assert public.toneturn_day_state(b, t - 3, 'UTC', t, t - 8, t - 4, t - 2) = 'pending', 'day-state: above aliveThrough, in pendingThrough';
  -- t - 9 holds a practice-log row (practised since owner 2026-12-01), so the day before runFrom with no practice is t - 10 (reward only)
  assert public.toneturn_day_state(b, t - 10, 'UTC', t, t - 8, t - 4, t - 2) = 'broken', 'day-state: before runFrom broken';
end $$;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}';
select public.toneturn_report_streak_cover(jsonb_build_array(
  jsonb_build_object('day', ((now() at time zone 'UTC')::date - 5)::text, 'kind', 'rest'),
  jsonb_build_object('day', '2026-13-45', 'kind', 'rest'),
  jsonb_build_object('day', ((now() at time zone 'UTC')::date - 4)::text, 'kind', 'fermata')));
reset role;
do $$
declare b uuid := '00000000-0000-4000-8000-0000000000b1'; t date := (now() at time zone 'UTC')::date;
begin
  assert (select count(*) from public.toneturn_streak_cover c where c.user_id = b) = 2, 'day-state: malformed date skipped, rest stored';
  assert public.toneturn_day_state(b, t - 5, 'UTC', t, null, null, null) = 'alive', 'day-state: rest row alive';
end $$;

-- ---------------------------------------------------------------- social-share-server-enforced
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';
create temp table fx_friends on commit drop as select * from public.toneturn_friends();
reset role;
do $$
begin
  assert (select week_xp is not null and share = 'activity' from fx_friends where relation = 'me'), 'share: me row full';
  assert (select week_xp is null and total_xp is null and streak is null and duets is null and course_levels is not null and share = 'levels'
          from fx_friends where user_id = '00000000-0000-4000-8000-0000000000b1'), 'share: levels friend';
  assert (select week_xp is null and course_levels is null and pins is null
          from fx_friends where user_id = '00000000-0000-4000-8000-0000000000c1'), 'share: nothing friend';
  assert (select week_xp is not null and since is not null from fx_friends where user_id = '00000000-0000-4000-8000-0000000000d1'), 'share: activity friend + since';
  assert (select share is null and since is null and week_xp is null and course_levels is null and name = 'Stranger'
          from fx_friends where relation = 'outgoing'), 'share: request identity only';
  assert (select bool_and(lessons_done is null and last_active is null and rating is null) from fx_friends), 'share: retired columns null';
end $$;

-- ---------------------------------------------------------------- social-share-default-age, social-feed-share-post
do $$
begin
  assert public.toneturn_share_level('00000000-0000-4000-8000-0000000000d1') = 'activity', 'default: adult → activity';
  assert public.toneturn_share_level('00000000-0000-4000-8000-0000000000e1') = 'levels', 'default: young stored activity → levels';
  assert public.toneturn_share_level('00000000-0000-4000-8000-0000000000f1') = 'levels', 'default: unknown year → levels';
end $$;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}';
select public.toneturn_post_activity('level', '{"course":"keys","level":2}');
do $$
declare ok boolean;
begin
  begin perform public.toneturn_post_activity('streak', '{"n":7}'); ok := false;
  exception when others then ok := sqlerrm = 'sharing levels only'; end;
  assert ok, 'feed-share-post: streak at levels raises';
end $$;
reset role;

-- ---------------------------------------------------------------- social-duel-names, social-room-names (internal readers)
do $$
declare a uuid := '00000000-0000-4000-8000-0000000000a1';
begin
  assert public.toneturn_name_for(a, '00000000-0000-4000-8000-0000000000b1') = 'Bebop', 'duel-names: friend nickname';
  assert public.toneturn_name_for(a, '00000000-0000-4000-8000-0000000000a3') = 'Stranger', 'duel-names: adult stranger';
  assert public.toneturn_name_for(a, '00000000-0000-4000-8000-0000000000e1') = 'Player', 'duel-names: young stranger';
  assert public.toneturn_name_for(a, '00000000-0000-4000-8000-0000000000f1') = 'Player', 'duel-names: unknown age';
  assert public.toneturn_name_for(a, '00000000-0000-4000-8000-0000000000a2') = 'Player', 'duel-names: anonymous';
  assert to_regprocedure('public.toneturn_room_create(text, integer, bigint, text[], text)') is null, 'room-names: legacy create dropped';
  assert to_regprocedure('public.toneturn_week_measure(uuid, date, text)') is null, 'week measure: 3-argument form dropped';
end $$;

-- ---------------------------------------------------------------- social-bingo-room
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';
create temp table fx_room on commit drop as
  select * from public.toneturn_room_create_v2('bingo-chords', 20, 7, array(select 'c' || g from generate_series(1, 20) g), 'IGNORED NICK', 5000, false);
reset role;
do $$
declare r uuid := (select id from fx_room);
begin
  assert (select nickname from public.toneturn_room_players where room_id = r) = 'Alto', 'room-names: p_nick ignored';
end $$;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}';
select public.toneturn_room_join((select code from fx_room), 'kid name');
reset role;
update public.toneturn_rooms set state = 'playing', round = 3, round_open = true, round_started_at = now() where id = (select id from fx_room);
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}';
select public.toneturn_bingo_claim((select id from fx_room), '0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15');
select public.toneturn_room_answer((select id from fx_room), 3, 'c4', 1000);
create temp table fx_state on commit drop as select public.toneturn_room_state((select id from fx_room)) as s;
reset role;
do $$
declare r uuid := (select id from fx_room); s jsonb := (select s from fx_state);
begin
  assert (select nickname from public.toneturn_room_players where room_id = r and user_id = '00000000-0000-4000-8000-0000000000e1') = 'Player 1', 'room-names: young → Player n';
  assert (select marks from public.toneturn_bingo_claims where room_id = r) = '0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15', 'bingo: 16-mark claim untruncated';
  assert (select called from public.toneturn_bingo_claims where room_id = r) = 4, 'bingo: called = round + 1';
  assert (select answered from public.toneturn_rooms where id = r) = 0, 'bingo: room_answer is a no-op';
  assert jsonb_array_length(s -> 'claims') = 1, 'bingo: room_state.claims';
  assert (select bool_and(p -> 'rating' = 'null'::jsonb) from jsonb_array_elements(s -> 'players') p), 'room-no-rating';
end $$;

-- ---------------------------------------------------------------- social-board-order / -window / -hide-me
-- class of teacher X with members A, B, C, D, N (all adult) ; A hides themself
insert into public.toneturn_classes (id, code, teacher, name, kind)
values ('00000000-0000-4000-8000-00000000c1a5', 'FXCLS1', '00000000-0000-4000-8000-0000000000a3', 'Fixture class', 'group');
insert into public.toneturn_class_members (class_id, user_id, joined_at)
select '00000000-0000-4000-8000-00000000c1a5', u, now() - interval '30 days'
from unnest(array['00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000c1',
                  '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000a2']::uuid[]) u;
update public.toneturn_classes set board_hidden = false where id = '00000000-0000-4000-8000-00000000c1a5';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}';
create temp table fx_board_t on commit drop as select public.toneturn_class_board('00000000-0000-4000-8000-00000000c1a5') as b;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';
select public.toneturn_class_hide_me('00000000-0000-4000-8000-00000000c1a5', true);
create temp table fx_board_a on commit drop as select public.toneturn_class_board('00000000-0000-4000-8000-00000000c1a5') as b;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000b1","role":"authenticated"}';
create temp table fx_board_b on commit drop as select public.toneturn_class_board('00000000-0000-4000-8000-00000000c1a5') as b;
-- D (Dorian) ranks 3rd of B, C, D, N on equal measures (name order), so N's row falls inside D's ±2 window; B ranks 1st and sees 1–3 only
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}';
create temp table fx_board_d on commit drop as select public.toneturn_class_board('00000000-0000-4000-8000-00000000c1a5') as b;
reset role;
do $$
declare t jsonb := (select b from fx_board_t); a jsonb := (select b from fx_board_a); bb jsonb := (select b from fx_board_b); d jsonb := (select b from fx_board_d);
begin
  assert jsonb_array_length(t -> 'rows') = 5 and (t -> 'rows' -> 0) ? 'self_hidden', 'board: teacher sees every row with self_hidden';
  assert (a ->> 'hidden_me')::boolean and jsonb_array_length(a -> 'rows') = 1, 'board-hide-me: own row only';
  assert not exists (select 1 from jsonb_array_elements(bb -> 'rows') r where r ->> 'name' = 'Alto'), 'board-hide-me: absent for others';
  assert jsonb_array_length(bb -> 'rows') <= 5 and not exists (select 1 from jsonb_array_elements(bb -> 'rows') r where r ? 'pos' or r ? 'self_hidden'),
    'board-window: no positions, no teacher fields';
  assert jsonb_array_length(bb -> 'rows') = 3 and (bb -> 'rows' -> 0 ->> 'me')::boolean, 'board-window: at the top, self plus 2 below';
  assert exists (select 1 from jsonb_array_elements(d -> 'rows') r where r ->> 'name' = 'Player'), 'board: anonymous member named Player';
  assert not exists (select 1 from jsonb_array_elements(d -> 'rows') r where r ->> 'name' = 'Nameless')
     and not exists (select 1 from jsonb_array_elements(bb -> 'rows') r where r ->> 'name' = 'Nameless'), 'board: anonymous nickname never shown';
end $$;
