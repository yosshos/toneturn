-- DRAFT — NOT APPLIED. Part of SPEC-TEACHER-VIEW v32.4 §4.3's phase-0 migration
-- `20270102000000_toneturn_teacher_view_0.sql` (SOCIAL v2.6 order: after PM `20261231000000` and SOCIAL S0
-- `20270101000000`, before S1 `20270103000000`). Only the two helpers whose full definition the spec states are drafted
-- here, as the SQL twins of the client's engine/resultKind.ts (RESULT_KIND_VERSION 1) and engine/sessionIds.ts testOf.
-- The rest of phase 0's server list (§4.3: projection, floors, week_measure 'days', toneturn_shown_streak, the settings
-- union trigger, the reward set with xp-carry in the four readers, the widened checks …) is written in the server pass.
--
-- Dry-run note (2026-12-01, client pass 1): nothing here was run against the live project. Before applying the full
-- phase-0 file: (1) apply PM 20261231000000 first; (2) run the file inside `begin; … rollback;` on a branch or the
-- local stack; (3) run tv-kind-parity-sql's SQL half: `select p_lesson, toneturn_result_kind(p_session, p_lesson)` over
-- the ids in engine/resultKind.ts (PATH_LESSON_IDS, NON_CATALOGUE_IDS) and compare with the client (the only allowed
-- difference: the client's `other` fallback is `ear` here); (4) tv-test-session-parity over the malformed ids in
-- tests/tvSessionIds.test.ts. The client works against the live schema without this file.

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
