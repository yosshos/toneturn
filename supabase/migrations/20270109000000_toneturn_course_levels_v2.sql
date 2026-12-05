-- ToneTurn / The 7th Sense — course_levels v2 (SPEC-PROGRESS-MODEL §2.10, §10.2 steps 2, 2b and 3 only).
-- After 20270108000000_toneturn_badge_fact_piecerun.sql. NOT APPLIED: written in the 0.179 spec-gap pass; the lead
-- dry-runs it (below) and applies it. Safe to re-run.
--
-- Why: from 0.179 the app sends `course_levels` as PM v2 `{ [course]: { l?, u?, a: { [axis]: AreaRec } } }` instead of
-- the Elo pp–ff names. The live cleaner (20270107120000) keeps only pp–ff strings, so until this migration is applied a
-- v2 payload is cleaned to {} and friends / teachers keep seeing no level (no worse than today: the v2 readers already
-- read a pp–ff string as "no level").
--
-- The rest of PM §10.2 (census, daily peers, activity rows and CHECK, phase 7 rating drop) is NOT in this file.
--
-- 1) toneturn_clean_course_levels v2: courses ear, voice, keys, guitar, bass, drums ('jazz' / 'exam' dropped); course
--    `l` and area `l` / `p` integers 0..8 (voice 0..7); axis ids ^[a-z]{2,16}$, at most 12 per course; `i` 0..0.95;
--    `v` only 1; `u` an ISO date. A malformed number or date raises class 22, which the profile save catches (2b).
--    It trims to fit: over 12 288 bytes it drops `u` older than 14 days, then `p` <= `l`, then areas without `l`, then
--    `i`, then the area maps, until it fits.
-- 2) The size constraint 512 -> 16 384 bytes.
-- 3) toneturn_set_profile per PM §10.2 step 2b (the spec's normative SQL): course_levels in its own guarded UPDATE, so a
--    bad payload keeps the old row and the rest of the profile saves; birth year set once or younger only.
-- 4) Old pp–ff rows wiped (a jsonb predicate, so the AreaRec key "p" is never hit).
--
-- DRY RUN (not run by the author; run each in `begin; ... rollback;` on the live project):
--   select count(*) filter (where course_levels <> '{}'::jsonb) from public.toneturn_profiles;     -- census before
--   select public.toneturn_clean_course_levels('{"keys":{"l":2,"a":{"technique":{"l":3,"i":0.42,"p":4}}}}');
--        -- expect the same shape back, "p" included
--   select public.toneturn_clean_course_levels('{"keys":"mf"}');                                    -- expect {}
--   select public.toneturn_clean_course_levels('{"jazz":{"l":2,"a":{}},"voice":{"l":8,"a":{}}}');   -- expect {"voice":{"a":{}}}
--   select pg_column_size(public.toneturn_clean_course_levels((select jsonb_object_agg(c, jsonb_build_object('l', 3,
--          'u', current_date::text, 'a', (select jsonb_object_agg('ax' || chr(96 + n), jsonb_build_object('l', 3, 'i', 0.5,
--          'p', 4, 'v', 1, 'u', current_date::text)) from generate_series(1, 12) n)))
--          from unnest(array['ear','voice','keys','guitar','bass','drums']) c)));                    -- expect <= 12 288
--   same with generate_series(1, 20)                                                                -- 12 areas kept, not rejected
--   select public.toneturn_clean_course_levels('{"keys":{"u":"2026-13-45","a":{}}}');                -- expect an error (22008)
--   as a signed-in test user: select public.toneturn_set_profile(p_icon => 'mic', p_course_levels =>
--          '{"keys":{"a":{"technique":{"i":"x"}}}}');  -- the icon saves, course_levels stays as it was
--   birth year: 1990 on a 2015 player keeps 2015; 2015 -> 2016 accepted; null -> 1990 stored; p_birth_year => 20150 ignored
--   after step 4: select count(*) from public.toneturn_profiles p where exists (select 1 from jsonb_each(p.course_levels) e
--          where jsonb_typeof(e.value) = 'string');                                                 -- expect 0

-- ---------------------------------------------------------------- 1) cleaner v2

-- One trim pass over one course record (stage 1..5). Internal: called only by the cleaner.
create or replace function public.toneturn_cl_trim(rec jsonb, stage int, old date)
returns jsonb language sql immutable set search_path = '' as $$
  select case
    when stage = 1 then
      (case when (rec->>'u')::date < old then rec - 'u' else rec end)
      || jsonb_build_object('a', coalesce((select jsonb_object_agg(e.key,
           case when (e.value->>'u')::date < old then e.value - 'u' else e.value end) from jsonb_each(rec->'a') e), '{}'::jsonb))
    when stage = 2 then
      rec || jsonb_build_object('a', coalesce((select jsonb_object_agg(e.key,
           case when e.value ? 'p' and e.value ? 'l' and (e.value->>'p')::int <= (e.value->>'l')::int then e.value - 'p' else e.value end)
           from jsonb_each(rec->'a') e), '{}'::jsonb))
    when stage = 3 then
      rec || jsonb_build_object('a', coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(rec->'a') e where e.value ? 'l'), '{}'::jsonb))
    when stage = 4 then
      rec || jsonb_build_object('a', coalesce((select jsonb_object_agg(e.key, e.value - 'i') from jsonb_each(rec->'a') e), '{}'::jsonb))
    else rec || '{"a":{}}'::jsonb
  end
$$;
revoke execute on function public.toneturn_cl_trim(jsonb, int, date) from public, anon, authenticated;

-- `stable`, not `immutable`: the trim reads current_date.
create or replace function public.toneturn_clean_course_levels(p jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  res jsonb := '{}'::jsonb;
  c record;
  a record;
  rec jsonb;
  areas jsonb;
  ar jsonb;
  top int;
  k int;
  n numeric;
  stage int := 0;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return res; end if;
  for c in select e.key, e.value from jsonb_each(p) e
           where e.key in ('ear', 'voice', 'keys', 'guitar', 'bass', 'drums') and jsonb_typeof(e.value) = 'object'
  loop
    top := case when c.key = 'voice' then 7 else 8 end;
    rec := '{}'::jsonb;
    if c.value ? 'l' then
      n := (c.value->>'l')::numeric;                       -- not a number: class 22, the save keeps the old row
      if n = trunc(n) and n between 0 and top then rec := rec || jsonb_build_object('l', n::int); end if;
    end if;
    if c.value ? 'u' then rec := rec || jsonb_build_object('u', to_char((c.value->>'u')::date, 'YYYY-MM-DD')); end if;
    areas := '{}'::jsonb;
    k := 0;
    if jsonb_typeof(c.value->'a') = 'object' then
      for a in select e.key, e.value from jsonb_each(c.value->'a') e
               where e.key ~ '^[a-z]{2,16}$' and jsonb_typeof(e.value) = 'object' order by e.key
      loop
        exit when k >= 12;
        ar := '{}'::jsonb;
        if a.value ? 'l' then
          n := (a.value->>'l')::numeric;
          if n = trunc(n) and n between 0 and top then ar := ar || jsonb_build_object('l', n::int); end if;
        end if;
        if a.value ? 'i' then
          n := (a.value->>'i')::numeric;
          if n between 0 and 0.95 then ar := ar || jsonb_build_object('i', n); end if;
        end if;
        if a.value ? 'p' then
          n := (a.value->>'p')::numeric;
          if n = trunc(n) and n between 0 and top then ar := ar || jsonb_build_object('p', n::int); end if;
        end if;
        if (a.value->>'v') = '1' then ar := ar || '{"v":1}'::jsonb; end if;
        if a.value ? 'u' then ar := ar || jsonb_build_object('u', to_char((a.value->>'u')::date, 'YYYY-MM-DD')); end if;
        areas := areas || jsonb_build_object(a.key, ar);
        k := k + 1;
      end loop;
    end if;
    res := res || jsonb_build_object(c.key, rec || jsonb_build_object('a', areas));
  end loop;
  -- trim to fit, so the output is always under the constraint
  while pg_column_size(res) > 12288 and stage < 5 loop
    stage := stage + 1;
    select coalesce(jsonb_object_agg(e.key, public.toneturn_cl_trim(e.value, stage, current_date - 14)), '{}'::jsonb)
      into res from jsonb_each(res) e;
  end loop;
  return res;
end $$;
revoke execute on function public.toneturn_clean_course_levels(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- 2) size constraint

alter table public.toneturn_profiles drop constraint if exists toneturn_profiles_course_levels_shape;
alter table public.toneturn_profiles add constraint toneturn_profiles_course_levels_shape
  check (jsonb_typeof(course_levels) = 'object' and pg_column_size(course_levels) <= 16384);

-- ---------------------------------------------------------------- 3) set profile (PM §10.2 step 2b, normative)

create or replace function public.toneturn_set_profile(
  p_nickname text default null, p_country text default null, p_icon text default null, p_color text default null,
  p_photo boolean default null, p_privacy jsonb default null, p_birth_year int default null,
  p_course_levels jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cur record;
  yr int := p_birth_year;
begin
  if me is null then raise exception 'not signed in'; end if;
  -- round 12 m4: an out-of-range year is ignored, so it never fails the rest of the save
  if yr is not null and (yr < 1900 or yr > extract(year from now())::int) then yr := null; end if;
  select nickname, nickname_changed_at into cur from public.toneturn_profiles where id = me;
  if p_nickname is not null and p_nickname is distinct from cur.nickname then
    if cur.nickname is not null and cur.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname: once per 30 days';
    end if;
    if exists (select 1 from public.toneturn_profiles where lower(nickname) = lower(p_nickname) and id <> me) then
      raise exception 'nickname: taken';
    end if;
    update public.toneturn_profiles set nickname = p_nickname, display_name = p_nickname,
      nickname_changed_at = case when cur.nickname is null then null else now() end where id = me;
  end if;
  update public.toneturn_profiles set
    country = coalesce(nullif(p_country, ''), country),
    avatar_icon = coalesce(p_icon, avatar_icon),
    avatar_color = coalesce(p_color, avatar_color),
    avatar_photo = coalesce(p_photo, avatar_photo) and not public.toneturn_is_young(me),
    privacy = coalesce(p_privacy, privacy),
    -- A-SOC-PM-3: set once, or younger only; a null p_birth_year keeps the stored year
    birth_year = case when birth_year is null or yr > birth_year
                      then coalesce(yr, birth_year) else birth_year end
  where id = me;
  if p_country = '' then update public.toneturn_profiles set country = null where id = me; end if;
  if p_course_levels is not null then
    begin
      update public.toneturn_profiles
        set course_levels = public.toneturn_clean_course_levels(p_course_levels)
      where id = me;
    exception when data_exception or check_violation then
      null;  -- keep the old course_levels; the rest of the profile is saved
    end;
  end if;
end $$;
revoke execute on function public.toneturn_set_profile(text, text, text, text, boolean, jsonb, int, jsonb) from public, anon;
grant execute on function public.toneturn_set_profile(text, text, text, text, boolean, jsonb, int, jsonb) to authenticated;

-- ---------------------------------------------------------------- 4) wipe the old pp–ff rows

update public.toneturn_profiles set course_levels = '{}'::jsonb
where exists (select 1 from jsonb_each(course_levels) e where jsonb_typeof(e.value) = 'string');
