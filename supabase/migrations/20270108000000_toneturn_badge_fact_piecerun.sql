-- ToneTurn / The 7th Sense — badge P06 "Steady Piece" (SPEC-SESSION-SUMMARY §9.3, owner-approved 2026-12-05).
-- After 20270107120000_toneturn_course_levels_drums.sql. Safe to re-run.
--
-- The piece coach writes `piecerun:<pieceId>` (the longest run of days on one piece, rule max). Same function as in
-- 20270104000000_toneturn_badges.sql with that one prefix added (the client twin: src/engine/badgeFacts.ts); until
-- this runs the server refuses the key and the badge stays on the device that earned it.

create or replace function public.toneturn_badge_fact_rule(p_key text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_key is null or char_length(p_key) = 0 or char_length(p_key) > 64 then null
    when p_key = 'league' then 'server-only:max'
    when p_key in ('vocalOctave', 'rangeNotes', 'steadySec', 'rushBpm', 'streakBest') then 'max'
    when p_key in ('evenCvTarget', 'pitchMemoryBest') then 'min'
    when strpos(p_key, ':') = 0 and strpos(p_key, '#') = 0 then null
    when p_key like 'tier:S02#_%' then 'server-only:first'
    when p_key like 'ded:_%' then 'server-only:first'
    when p_key like 'piecebpm:_%' then 'max'
    when p_key like 'piecerun:_%' then 'max'
    when p_key like 'chalwon:_%' then 'max'
    when p_key like 'chorus:_%' then 'first'
    when p_key like 'vocal:_%' then 'first'
    when p_key like 'piece:_%' then 'first'
    when p_key like 'tier:_%' then 'first'
    when p_key like 'game:_%' then 'max'
    when p_key like 'chal:_%' then 'max'
    else null
  end
$$;
revoke execute on function public.toneturn_badge_fact_rule(text) from public, anon;
