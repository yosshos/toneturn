-- ToneTurn / The 7th Sense — course_levels v3 (SPEC-MULTI-TRACK §4.3, MT4). After 20270115000000.
-- NOT APPLIED: written by the MT screens build and dry-run only (begin; ... rollback;); the lead applies it. Safe to re-run.
--
-- Why: from MT4 the app sends, per course with tracks, `{ l, u, a, s?, t?: { [track]: { l?, u?, a } }, o?: [track, …] }`
-- (`s` = the shared-core level, `t` = each track's record, `o` = the learner's track order, main first). The v2 cleaner
-- (20270109010000) rebuilds each course from `l`, `u` and `a` only, so `s`, `t` and `o` were dropped on save, and the
-- teacher's view (20270110000000) kept only `l`, `u` and two areas: friends, Compare and teachers saw the v2 level only.
-- `l` / `a` stay the higher track's record for old app versions (v2 readers), so nothing changes for them.
--
-- 1) toneturn_cl_rec: one `{ l, u, a }` record cleaned by the v2 rules (a course, or one of its tracks). Internal.
-- 2) toneturn_clean_course_levels v3: the v2 rules, plus `s` (integer 0..top), `t` (at most 3 tracks, ids
--    ^[a-z]{2,16}$, each cleaned as a course record) and `o` (strings naming kept tracks, first occurrence only, in the
--    sent order). The trim (toneturn_cl_trim3) runs each stage on the course record and on each of its tracks.
-- 3) toneturn_cl_teacher v3: also `s`, `t` (each track's `l` only: the card shows "Classical 5 · Jazz 3") and `o`.
--
-- DRY RUN (begin; <this file>; <checks>; rollback;):
--   select public.toneturn_clean_course_levels('{"keys":{"l":6,"s":5,"a":{"technique":{"l":5}},
--          "t":{"classical":{"l":5,"a":{"time":{"l":6}}},"jazz":{"l":3,"a":{}}},"o":["classical","jazz","jazz","rock"]}}');
--        -- expect s 5, both tracks, o ["classical","jazz"] (repeat and the unsent "rock" dropped)
--   select public.toneturn_clean_course_levels('{"keys":{"l":2,"a":{}}}');           -- v2 record: no s / t / o added
--   select public.toneturn_clean_course_levels('{"keys":{"s":9,"t":{"x":{"l":2}},"a":{}}}');  -- s and the bad id dropped
--   select public.toneturn_cl_teacher('{"keys":{"l":6,"s":5,"t":{"classical":{"l":5,"a":{"time":{"l":6}}},"jazz":{}},
--          "o":["classical","jazz"],"a":{}}}');                                      -- t {classical:{l:5}, jazz:{}}
--   pg_column_size of a full v3 payload (6 courses, keys with 3 tracks × 12 areas)   -- expect <= 12 288 after the trim

-- ---------------------------------------------------------------- 1) one record

create or replace function public.toneturn_cl_rec(v jsonb, top int)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  rec jsonb := '{}'::jsonb;
  areas jsonb := '{}'::jsonb;
  ar jsonb;
  a record;
  k int := 0;
  n numeric;
begin
  if v is null or jsonb_typeof(v) <> 'object' then return '{"a":{}}'::jsonb; end if;
  if v ? 'l' then
    n := (v->>'l')::numeric;                               -- not a number: class 22, the save keeps the old row
    if n = trunc(n) and n between 0 and top then rec := rec || jsonb_build_object('l', n::int); end if;
  end if;
  if v ? 'u' then rec := rec || jsonb_build_object('u', to_char((v->>'u')::date, 'YYYY-MM-DD')); end if;
  if jsonb_typeof(v->'a') = 'object' then
    for a in select e.key, e.value from jsonb_each(v->'a') e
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
  return rec || jsonb_build_object('a', areas);
end $$;
revoke execute on function public.toneturn_cl_rec(jsonb, int) from public, anon, authenticated;

-- One trim stage over a course record and each of its tracks (toneturn_cl_trim keeps every other key). Internal.
create or replace function public.toneturn_cl_trim3(rec jsonb, stage int, old date)
returns jsonb language sql immutable set search_path = '' as $$
  select public.toneturn_cl_trim(rec, stage, old)
    || case when jsonb_typeof(rec->'t') = 'object' then jsonb_build_object('t', coalesce((select jsonb_object_agg(e.key,
         public.toneturn_cl_trim(e.value, stage, old)) from jsonb_each(rec->'t') e), '{}'::jsonb)) else '{}'::jsonb end
$$;
revoke execute on function public.toneturn_cl_trim3(jsonb, int, date) from public, anon, authenticated;

-- ---------------------------------------------------------------- 2) cleaner v3

create or replace function public.toneturn_clean_course_levels(p jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  res jsonb := '{}'::jsonb;
  c record;
  t record;
  rec jsonb;
  tr jsonb;
  o jsonb;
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
    rec := public.toneturn_cl_rec(c.value, top);
    -- v3: the shared-core level
    if c.value ? 's' then
      n := (c.value->>'s')::numeric;
      if n = trunc(n) and n between 0 and top then rec := rec || jsonb_build_object('s', n::int); end if;
    end if;
    -- v3: each track's record (at most 3) and the learner's order of the kept tracks
    if jsonb_typeof(c.value->'t') = 'object' then
      tr := '{}'::jsonb;
      k := 0;
      for t in select e.key, e.value from jsonb_each(c.value->'t') e
               where e.key ~ '^[a-z]{2,16}$' and jsonb_typeof(e.value) = 'object' order by e.key
      loop
        exit when k >= 3;
        tr := tr || jsonb_build_object(t.key, public.toneturn_cl_rec(t.value, top));
        k := k + 1;
      end loop;
      if tr <> '{}'::jsonb then
        rec := rec || jsonb_build_object('t', tr);
        if jsonb_typeof(c.value->'o') = 'array' then
          select coalesce(jsonb_agg(to_jsonb(x.id) order by x.i), '[]'::jsonb) into o
          from (select distinct on (y.id) y.id, y.i
                from (select e.value #>> '{}' as id, e.i from jsonb_array_elements(c.value->'o') with ordinality e(value, i)
                      where jsonb_typeof(e.value) = 'string') y
                where tr ? y.id
                order by y.id, y.i) x;
          if jsonb_array_length(o) > 0 then rec := rec || jsonb_build_object('o', o); end if;
        end if;
      end if;
    end if;
    res := res || jsonb_build_object(c.key, rec);
  end loop;
  -- trim to fit, so the output is always under the constraint (tracks trimmed with their course)
  while pg_column_size(res) > 12288 and stage < 5 loop
    stage := stage + 1;
    select coalesce(jsonb_object_agg(e.key, public.toneturn_cl_trim3(e.value, stage, current_date - 14)), '{}'::jsonb)
      into res from jsonb_each(res) e;
  end loop;
  return res;
end $$;
revoke execute on function public.toneturn_clean_course_levels(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3) teacher view v3

-- The teacher's small view of `course_levels`: per course `l`, `u`, the top two areas {l, i}, and (v3) `s`, each
-- track's `l` and the track order `o`; any non-object value is dropped, so the client never shows a retired mark.
create or replace function public.toneturn_cl_teacher(p_cl jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.key, jsonb_strip_nulls(jsonb_build_object(
      'l', case when jsonb_typeof(c.value -> 'l') = 'number' then c.value -> 'l' end,
      'u', case when jsonb_typeof(c.value -> 'u') = 'string' then c.value -> 'u' end,
      's', case when jsonb_typeof(c.value -> 's') = 'number' then c.value -> 's' end,
      't', (select jsonb_object_agg(tk.key, jsonb_strip_nulls(jsonb_build_object('l',
                     case when jsonb_typeof(tk.value -> 'l') = 'number' then tk.value -> 'l' end)))
            from jsonb_each(case when jsonb_typeof(c.value -> 't') = 'object' then c.value -> 't' else '{}'::jsonb end) tk
            where jsonb_typeof(tk.value) = 'object'),
      'o', case when jsonb_typeof(c.value -> 'o') = 'array' then c.value -> 'o' end,
      'a', coalesce((
        select jsonb_object_agg(t.key, jsonb_strip_nulls(jsonb_build_object('l', t.value -> 'l', 'i', t.value -> 'i')))
        from (
          select a.key, a.value from jsonb_each(case when jsonb_typeof(c.value -> 'a') = 'object' then c.value -> 'a' else '{}'::jsonb end) a
          where jsonb_typeof(a.value) = 'object'
          order by case when jsonb_typeof(a.value -> 'l') = 'number' then (a.value ->> 'l')::numeric else -1 end desc,
                   case when jsonb_typeof(a.value -> 'i') = 'number' then (a.value ->> 'i')::numeric else -1 end desc, a.key
          limit 2) t), '{}'::jsonb)))), '{}'::jsonb)
  from jsonb_each(case when jsonb_typeof(p_cl) = 'object' then p_cl else '{}'::jsonb end) c
  where jsonb_typeof(c.value) = 'object'
$$;
revoke all on function public.toneturn_cl_teacher(jsonb) from public, anon, authenticated;
