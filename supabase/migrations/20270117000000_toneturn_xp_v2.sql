-- SPEC-XP v0.2 §12 (owner approved 2026-12-19): the server side of the one XP formula. Land BEFORE the client release
-- that flips the switch (src/engine/xp.ts XP_V2_FROM); harmless before it (it only loosens a bound and adds a column).
--   1. Row bound: xp <= total * 60 (MAX_TAKE_XP = 5 × 4 × 2 × 1.5), was total * 20 (SPEC-TEACHER-VIEW §4.2.1 XP_PER_ITEM).
--      Client twin: src/engine/xpCarry.ts rowXpPerItem (20 until the switch, 60 from it).
--   2. Scale tag: toneturn_lesson_results.xp_v smallint — 2 on every row the new client writes after the switch, null on
--      old-scale rows (no back-conversion). Client twin: src/cloud/cloud.ts toRow.
--   3. The switch moment on the server: toneturn_xp_v2_from() — null = OFF (as in the client). On the switch release a
--      one-line migration replaces it with the Monday 00:00 UTC.
--   4. League promotion thresholds (§6): tier 5 ≥ 500 → 2,500, tier 6 ≥ 900 → 5,000, for weeks that started on or after
--      the switch (the move of week W is computed in week W + 1). Client twin: src/engine/league.ts minXpOf.
-- Safe to re-run. Dry-run first: begin; … rollback;

alter table public.toneturn_lesson_results drop constraint if exists xp_plausible;
alter table public.toneturn_lesson_results add constraint xp_plausible check (xp <= total * 60);

alter table public.toneturn_lesson_results add column if not exists xp_v smallint;
alter table public.toneturn_lesson_results drop constraint if exists toneturn_lesson_results_xp_v_check;
alter table public.toneturn_lesson_results add constraint toneturn_lesson_results_xp_v_check check (xp_v is null or xp_v = 2);

create or replace function public.toneturn_xp_v2_from()
returns timestamptz language sql immutable set search_path = '' as $$
  select null::timestamptz;
$$;
revoke execute on function public.toneturn_xp_v2_from() from public, anon, authenticated;

-- The same rule as 20261120000000, with the thresholds on the new scale once the week being moved started after the
-- switch (now() is in the week after it). stable, not immutable: it reads the clock.
create or replace function public.toneturn_league_move(p_tier int, p_rank int, p_n int, p_xp int)
returns int language sql stable set search_path = '' as $$
  select case
    when p_xp > 0 and p_tier < 7 and p_rank <= (case when p_tier <= 3 then 5 when p_tier = 4 then 4 when p_tier = 5 then 3 else 1 end)
         and p_xp >= (case
           when public.toneturn_xp_v2_from() is not null and now() >= public.toneturn_xp_v2_from() + interval '7 days'
             then (case when p_tier = 5 then 2500 when p_tier = 6 then 5000 else 1 end)
           else (case when p_tier = 5 then 500 when p_tier = 6 then 900 else 1 end) end) then 1
    when p_n >= 10 and p_tier > 1 and p_rank > p_n - (case when p_tier <= 5 then 5 when p_tier = 6 then 6 else 8 end) then -1
    else 0 end;
$$;
revoke execute on function public.toneturn_league_move(int, int, int, int) from public, anon, authenticated;
