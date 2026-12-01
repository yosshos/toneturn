-- SPEC-BADGES v13.9 §2.3: `toneturn_badge_facts`, the measured badge facts that used to live on one device only.
-- After SOCIAL S1 (20270103000000). NOT APPLIED: dry-run first (owner).
--
--   1. the table (select-only for its owner; no insert / update / delete policy, so a client never writes a row
--      directly) and its one write path, `toneturn_badge_facts_put(p jsonb)`, which derives each key's merge rule from
--      the key prefix (never from the payload), refuses unknown / server-only keys and new keys past the 2,000-row cap
--      (each bad key alone; the rest of the batch applies), clamps a future `at` to now(), and prunes `chal:<m>:*` rows
--      13 months after m once `chalwon:<m>` is held;
--   2. `toneturn_dedication_done` writes the sender's S05 fact (`ded:<giftId>`), plus a one-time backfill;
--   3. the league trigger writes S02's facts (`league`, `tier:S02#<k>`) only for a real promotion, plus a one-time
--      backfill with the same condition.
--   `toneturn_friends()` is not here: SPEC-SOCIAL v2.6 §3.1 owns it and serves `since` (friends only).
--
-- FRESH START (memory: fresh-start round): the server fresh-start delete must include this table:
--   delete from public.toneturn_badge_facts;   -- with the lesson results, drill items, … of the epoch bump
-- and the cutoff literal below ('2026-11-24T18:45:00Z' = PROGRESS_CUTOFF, src/storage/progress.ts) moves with it.
-- `toneturn_leagues` survives an epoch, so S02 can come back (dated by the next real promotion week): accepted.

-- ===================================================================== 1. the table and its RPC

create table if not exists public.toneturn_badge_facts (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 64),
  v numeric not null check (v between -1e6 and 1e6),
  at timestamptz not null,
  primary key (user_id, key)
);
alter table public.toneturn_badge_facts enable row level security;
revoke all on public.toneturn_badge_facts from anon, authenticated;
grant select on public.toneturn_badge_facts to authenticated;
drop policy if exists toneturn_badge_facts_own on public.toneturn_badge_facts;
create policy toneturn_badge_facts_own on public.toneturn_badge_facts for select to authenticated using (user_id = (select auth.uid()));

-- The rule of a key (the client's factRule twin, src/engine/badgeFacts.ts): colon-less keys match exactly; the others by
-- prefix, longest first, the server-only rows before the client rows (`tier:S02#1` is server-only, never `tier:`).
-- Returns 'first' | 'max' | 'min', or 'server-only:<rule>' for keys only the server writes, or null (unknown).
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

-- One batch: [{ "key": text, "v": number, "at": iso }]. Returns { "refused": [{ "key", "reason" }] }; every reason is
-- permanent (the client marks the key and never retries it).
create or replace function public.toneturn_badge_facts_put(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  e jsonb;
  k text;
  rule text;
  val numeric;
  t timestamptz;
  n int;
  refused jsonb := '[]'::jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  if p is null or jsonb_typeof(p) <> 'array' then raise exception 'bad batch'; end if;
  if jsonb_array_length(p) > 500 then raise exception 'too many facts'; end if;
  for e in select x from jsonb_array_elements(p) as x loop
    k := e ->> 'key';
    rule := public.toneturn_badge_fact_rule(k);
    if rule is null then
      refused := refused || jsonb_build_array(jsonb_build_object('key', coalesce(k, ''), 'reason', 'prefix'));
      continue;
    end if;
    if rule like 'server-only:%' then
      refused := refused || jsonb_build_array(jsonb_build_object('key', k, 'reason', 'server-only'));
      continue;
    end if;
    begin
      val := (e ->> 'v')::numeric;
      t := least((e ->> 'at')::timestamptz, now());
    exception when others then
      refused := refused || jsonb_build_array(jsonb_build_object('key', k, 'reason', 'prefix'));
      continue;
    end;
    if val is null or t is null or val < -1e6 or val > 1e6 then
      refused := refused || jsonb_build_array(jsonb_build_object('key', k, 'reason', 'prefix'));
      continue;
    end if;
    -- the cap: only NEW keys are refused at 2,000 rows (an update to an existing key always applies)
    if not exists (select 1 from public.toneturn_badge_facts f where f.user_id = me and f.key = k) then
      select count(*) into n from public.toneturn_badge_facts f where f.user_id = me;
      if n >= 2000 then
        refused := refused || jsonb_build_array(jsonb_build_object('key', k, 'reason', 'cap'));
        continue;
      end if;
    end if;
    insert into public.toneturn_badge_facts as f (user_id, key, v, at) values (me, k, val, t)
    on conflict (user_id, key) do update set
      v = case
        when rule = 'first' then case when excluded.at < f.at then excluded.v else f.v end
        when rule = 'max' then greatest(f.v, excluded.v)
        else least(f.v, excluded.v) end,
      at = case
        when rule = 'first' then least(f.at, excluded.at)
        when rule = 'max' then case when excluded.v > f.v then excluded.at when excluded.v < f.v then f.at else least(f.at, excluded.at) end
        else case when excluded.v < f.v then excluded.at when excluded.v > f.v then f.at else least(f.at, excluded.at) end end;
  end loop;
  -- the prune: a device's monthly challenge rows go 13 months after their month, once the month is closed
  delete from public.toneturn_badge_facts f
  where f.user_id = me and f.key like 'chal:%'
    and exists (select 1 from public.toneturn_badge_facts w where w.user_id = me and w.key = 'chalwon:' || substr(f.key, 6, 7))
    and (to_date(substr(f.key, 6, 7) || '-01', 'YYYY-MM-DD') + interval '13 months') <= now();
  return jsonb_build_object('refused', refused);
end $$;
revoke execute on function public.toneturn_badge_facts_put(jsonb) from public, anon;
grant execute on function public.toneturn_badge_facts_put(jsonb) to authenticated;

-- ===================================================================== 2. S05: the dedication fact (server-written)

-- The body of 20261205000000 plus the sender's `ded:<giftId>` fact after the done_at update.
create or replace function public.toneturn_dedication_done(p_gift uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  g record;
begin
  select * into g from public.toneturn_gifts x where x.id = p_gift and x.to_user = me and x.kind = 'dedication';
  if g.id is null then raise exception 'no dedication'; end if;
  if g.done_at is not null then return; end if;
  update public.toneturn_gifts x set done_at = now() where x.id = p_gift;
  -- SPEC-BADGES S05: the sender's fact (server inserts bypass the client cap; never pruned)
  insert into public.toneturn_badge_facts (user_id, key, v, at)
  values (g.from_user, 'ded:' || g.id, 1, now())
  on conflict (user_id, key) do nothing;
  if not public.toneturn_blocked_either(g.from_user, me) then
    perform public.toneturn_gift_enqueue(g.from_user, 'dedication_done', jsonb_build_object('from', public.toneturn_public_name(me), 'title', g.title));
  end if;
end $$;
revoke all on function public.toneturn_dedication_done(uuid) from public, anon;
grant execute on function public.toneturn_dedication_done(uuid) to authenticated;

-- one-time backfill
insert into public.toneturn_badge_facts (user_id, key, v, at)
select g.from_user, 'ded:' || g.id, 1, g.done_at
from public.toneturn_gifts g
where g.kind = 'dedication' and g.done_at is not null and g.done_at >= timestamptz '2026-11-24T18:45:00Z'
on conflict (user_id, key) do nothing;

-- ===================================================================== 3. S02: the league facts (server-written)

-- Only a real promotion: the user's previous-week row exists with a lower tier. A first row placed by rating and a
-- returner's decayed row give nothing (S02 reads no Elo). Every threshold 4 / 5 / 6 / 7 at or below the new tier gets
-- its key, dated by that week (clamped to the cutoff); an existing key keeps its earlier date.
create or replace function public.toneturn_league_badge_facts() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  prev int;
  at_ timestamptz := greatest(new.week::timestamptz, timestamptz '2026-11-24T18:45:00Z');  -- PROGRESS_CUTOFF
begin
  select p.tier into prev from public.toneturn_leagues p
  where p.user_id = new.user_id and p.week = new.week - 7;
  if prev is null or prev >= new.tier then return new; end if;            -- placement, decay or no rise
  insert into public.toneturn_badge_facts (user_id, key, v, at)
  values (new.user_id, 'league', new.tier, at_)
  on conflict (user_id, key) do update set v = excluded.v, at = excluded.at
    where excluded.v > public.toneturn_badge_facts.v;
  insert into public.toneturn_badge_facts (user_id, key, v, at)
  select new.user_id, 'tier:S02#' || t.k, t.k, at_
  from unnest(array[4, 5, 6, 7]) with ordinality as t(min_tier, k)
  where t.min_tier <= new.tier
  on conflict (user_id, key) do update set at = least(public.toneturn_badge_facts.at, excluded.at);
  return new;
end $$;
revoke execute on function public.toneturn_league_badge_facts() from public, anon;
drop trigger if exists toneturn_leagues_badge_facts on public.toneturn_leagues;
create trigger toneturn_leagues_badge_facts after insert or update of tier on public.toneturn_leagues
  for each row execute function public.toneturn_league_badge_facts();

-- one-time backfill, in week order, with the same promotion condition (live: 2 rows, max tier 1 — nothing qualifies)
do $$
declare
  r record;
  at_ timestamptz;
begin
  for r in
    select l.user_id, l.week, l.tier
    from public.toneturn_leagues l
    where exists (select 1 from public.toneturn_leagues p where p.user_id = l.user_id and p.week = l.week - 7 and p.tier < l.tier)
    order by l.week
  loop
    at_ := greatest(r.week::timestamptz, timestamptz '2026-11-24T18:45:00Z');
    insert into public.toneturn_badge_facts (user_id, key, v, at)
    values (r.user_id, 'league', r.tier, at_)
    on conflict (user_id, key) do update set v = excluded.v, at = excluded.at
      where excluded.v > public.toneturn_badge_facts.v;
    insert into public.toneturn_badge_facts (user_id, key, v, at)
    select r.user_id, 'tier:S02#' || t.k, t.k, at_
    from unnest(array[4, 5, 6, 7]) with ordinality as t(min_tier, k)
    where t.min_tier <= r.tier
    on conflict (user_id, key) do update set at = least(public.toneturn_badge_facts.at, excluded.at);
  end loop;
end $$;
