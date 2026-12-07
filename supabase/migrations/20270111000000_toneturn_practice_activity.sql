-- One practice-activity record per session, every kind (owner 2026-12-07: "I practised the Minuet on my computer; on
-- my phone Progress showed nothing of today"). The client grows a session's record on every take (running active time,
-- takes, clean takes, last take) and sends it within seconds; another device pulls the records changed since its last
-- pull. The put merges by the larger value per growing field (never shrinks a record, idempotent, any order), so a
-- repeated or late upload is harmless. The lesson rows (XP, Path, leagues, the teacher's view) stay append-only and
-- unchanged; a record shares its row's session id (technique, the piece coach) or lists the rows it wrote.
--
-- Also the piece coach's lasting state per piece (plan, flow, days, sessions, the open session), so the phone shows the
-- piece and its streak and a session carries on on another device. Base-version put like the drill items: a write
-- that did not see the server's latest copy is refused; the client pulls, merges and puts again.
--
-- All access through security-definer functions (auth.uid() checked); the tables are readable by their owner only
-- (RLS like toneturn_lesson_results) and have no write grants. Additive; safe to re-run.

-- ------------------------------------------------------------------------------------------- practice activity

create table if not exists public.toneturn_practice_activity (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 4 and 64),
  lesson_id text not null check (char_length(lesson_id) between 1 and 40),
  -- the kind table's SQL twin (toneturn_result_kind), fixed at the first put
  kind text not null,
  course text check (course is null or course in ('keys', 'guitar', 'bass', 'drums', 'voice', 'ear')),
  started_at timestamptz not null,
  last_at timestamptz not null,
  duration_ms int not null default 0 check (duration_ms between 0 and 86400000),
  takes int not null default 0 check (takes between 0 and 100000),
  clean int not null default 0 check (clean >= 0),
  row_ids text[] not null default '{}' check (cardinality(row_ids) <= 50),
  final boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint toneturn_activity_clean_le_takes check (clean <= takes),
  constraint toneturn_activity_order check (started_at <= last_at)
);
create index if not exists toneturn_practice_activity_since on public.toneturn_practice_activity (user_id, updated_at, id);
create index if not exists toneturn_practice_activity_last on public.toneturn_practice_activity (user_id, last_at);

alter table public.toneturn_practice_activity enable row level security;
revoke all on public.toneturn_practice_activity from anon, authenticated;
grant select on public.toneturn_practice_activity to authenticated;
drop policy if exists "own activity: read" on public.toneturn_practice_activity;
create policy "own activity: read" on public.toneturn_practice_activity for select to authenticated using ((select auth.uid()) = user_id);

-- Up to 200 records {id, lesson_id, course, started_at, last_at, duration_ms, takes, clean, row_ids, final}. Each joins
-- the stored copy: the larger duration / takes / clean / last take, the earlier start, the union of row ids, final once
-- final. A malformed record is skipped (never fails the batch). Returns the ids it holds now (written now or already there).
create or replace function public.toneturn_activity_put(p_rows jsonb)
returns table (id text, updated_at timestamptz) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 200 then raise exception 'too many records'; end if;
  if (select count(*) from toneturn_practice_activity a where a.user_id = uid) > 50000 then raise exception 'too many records'; end if;
  return query
    with raw as (
      select e ->> 'id' as rid,
             e ->> 'lesson_id' as lid,
             nullif(e ->> 'course', '') as course,
             (e ->> 'started_at') as s_at,
             (e ->> 'last_at') as l_at,
             e -> 'duration_ms' as dur,
             e -> 'takes' as tk,
             e -> 'clean' as cl,
             e -> 'row_ids' as rows_,
             coalesce((e ->> 'final')::boolean, false) as fin
      from jsonb_array_elements(p_rows) as e
      where jsonb_typeof(e) = 'object'
    ), ok as (
      select distinct on (rid) rid, lid,
             case when course in ('keys', 'guitar', 'bass', 'drums', 'voice', 'ear') then course end as course,
             least(s_at::timestamptz, l_at::timestamptz, now()) as s_at,
             least(greatest(l_at::timestamptz, s_at::timestamptz), now() + interval '5 minutes') as l_at,
             least(86400000, greatest(0, round((dur #>> '{}')::numeric)))::int as dur,
             least(100000, greatest(0, round((tk #>> '{}')::numeric)))::int as tk,
             least(100000, greatest(0, round((cl #>> '{}')::numeric)))::int as cl,
             coalesce((select array_agg(distinct r order by r) from (
                 select r from jsonb_array_elements_text(case when jsonb_typeof(rows_) = 'array' then rows_ else '[]'::jsonb end) as r
                 where char_length(r) between 4 and 64 limit 50) q), '{}'::text[]) as rows_,
             fin
      from raw
      where char_length(coalesce(rid, '')) between 4 and 64
        and char_length(coalesce(lid, '')) between 1 and 40
        and s_at ~ '^\d{4}-\d{2}-\d{2}T' and l_at ~ '^\d{4}-\d{2}-\d{2}T'
        and jsonb_typeof(dur) = 'number' and jsonb_typeof(tk) = 'number' and jsonb_typeof(cl) = 'number'
    ), up as (
      insert into toneturn_practice_activity as t (user_id, id, lesson_id, kind, course, started_at, last_at, duration_ms, takes, clean, row_ids, final, updated_at)
      select uid, ok.rid, ok.lid, toneturn_result_kind(ok.rid, ok.lid), ok.course, ok.s_at, ok.l_at, ok.dur, ok.tk, least(ok.cl, ok.tk), ok.rows_, ok.fin, clock_timestamp()
      from ok
      on conflict (user_id, id) do update set
        course = coalesce(t.course, excluded.course),
        started_at = least(t.started_at, excluded.started_at),
        last_at = greatest(t.last_at, excluded.last_at),
        duration_ms = greatest(t.duration_ms, excluded.duration_ms),
        takes = greatest(t.takes, excluded.takes),
        clean = least(greatest(t.clean, excluded.clean), greatest(t.takes, excluded.takes)),
        row_ids = (select coalesce(array_agg(distinct r order by r), '{}'::text[]) from (select r from unnest(t.row_ids || excluded.row_ids) as r order by r limit 50) q),
        final = t.final or excluded.final,
        updated_at = excluded.updated_at
      -- nothing new: the stored copy stays as it is (its updated_at too, so other devices do not pull it again)
      where excluded.duration_ms > t.duration_ms or excluded.takes > t.takes or excluded.clean > t.clean
         or excluded.last_at > t.last_at or excluded.started_at < t.started_at
         or (excluded.final and not t.final) or (t.course is null and excluded.course is not null)
         or not (excluded.row_ids <@ t.row_ids)
      returning t.id, t.updated_at
    )
    -- the records written now, and the ones already holding everything sent (the outer query sees the table as it was)
    select up.id, up.updated_at from up
    union all
    select a.id, a.updated_at from toneturn_practice_activity a
    where a.user_id = uid and a.id in (select ok.rid from ok) and a.id not in (select up.id from up);
end $$;

-- The player's records changed after a cursor (updated after p_since, or at p_since with a larger id), at most p_limit.
create or replace function public.toneturn_activity_get(p_since timestamptz, p_after text default null, p_limit int default 500)
returns table (id text, lesson_id text, kind text, course text, started_at timestamptz, last_at timestamptz, duration_ms int, takes int, clean int, row_ids text[], final boolean, updated_at timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  return query
    select a.id, a.lesson_id, a.kind, a.course, a.started_at, a.last_at, a.duration_ms, a.takes, a.clean, a.row_ids, a.final, a.updated_at
    from toneturn_practice_activity a
    where a.user_id = auth.uid()
      and (p_since is null or a.updated_at > p_since or (p_after is not null and a.updated_at = p_since and a.id > p_after))
    order by a.updated_at, a.id
    limit greatest(1, least(coalesce(p_limit, 500), 1000));
end $$;

revoke all on function public.toneturn_activity_put(jsonb) from public, anon;
revoke all on function public.toneturn_activity_get(timestamptz, text, int) from public, anon;
grant execute on function public.toneturn_activity_put(jsonb) to authenticated;
grant execute on function public.toneturn_activity_get(timestamptz, text, int) to authenticated;

-- ------------------------------------------------------------------------------------------- piece coach state

create table if not exists public.toneturn_piece_state (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  piece_key text not null check (char_length(piece_key) between 1 and 120),
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 262144),
  -- the score (null: the client keeps it, or a later put sends it); kept apart so a take's put stays small
  score jsonb check (score is null or pg_column_size(score) <= 1048576),
  updated_at timestamptz not null default now(),
  primary key (user_id, piece_key)
);
create index if not exists toneturn_piece_state_since on public.toneturn_piece_state (user_id, updated_at, piece_key);
alter table public.toneturn_piece_state enable row level security;
revoke all on public.toneturn_piece_state from anon, authenticated;
grant select on public.toneturn_piece_state to authenticated;
drop policy if exists "own piece state: read" on public.toneturn_piece_state;
create policy "own piece state: read" on public.toneturn_piece_state for select to authenticated using ((select auth.uid()) = user_id);

-- Up to 50 pieces {key, state, score?, base?}. A row is replaced only when the put saw its latest version (base =
-- its updated_at) or it is new; a null score keeps the stored one. Returns the keys written and their new versions.
create or replace function public.toneturn_piece_state_put(p_items jsonb)
returns table (piece_key text, updated_at timestamptz) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then raise exception 'too many pieces'; end if;
  if (select count(*) from toneturn_piece_state p where p.user_id = uid) > 500 then raise exception 'too many pieces'; end if;
  return query
    with x as (
      select distinct on (e ->> 'key') e ->> 'key' as k, e -> 'state' as st,
             case when jsonb_typeof(e -> 'score') = 'object' and pg_column_size(e -> 'score') <= 1048576 then e -> 'score' end as sc,
             nullif(e ->> 'base', '')::timestamptz as base
      from jsonb_array_elements(p_items) as e
      where jsonb_typeof(e) = 'object' and jsonb_typeof(e -> 'state') = 'object'
        and char_length(coalesce(e ->> 'key', '')) between 1 and 120
        and pg_column_size(e -> 'state') <= 262144
    ), up as (
      insert into toneturn_piece_state as t (user_id, piece_key, state, score, updated_at)
      select uid, x.k, x.st, x.sc, clock_timestamp() from x
      on conflict (user_id, piece_key) do update set state = excluded.state, score = coalesce(excluded.score, t.score), updated_at = excluded.updated_at
        where t.updated_at <= coalesce((select x2.base from x as x2 where x2.k = t.piece_key), '-infinity'::timestamptz)
      returning t.piece_key, t.updated_at
    )
    select up.piece_key, up.updated_at from up;
end $$;

-- The player's pieces changed after a cursor; the score only when asked (a device that lacks the piece).
create or replace function public.toneturn_piece_state_get(p_since timestamptz, p_after text default null, p_limit int default 100, p_keys text[] default null)
returns table (piece_key text, state jsonb, score jsonb, updated_at timestamptz) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  return query
    select p.piece_key, p.state, case when p_keys is not null and p.piece_key = any (p_keys) then p.score end, p.updated_at
    from toneturn_piece_state p
    where p.user_id = auth.uid()
      and (p_keys is not null and p.piece_key = any (p_keys)
           or p_keys is null and (p_since is null or p.updated_at > p_since or (p_after is not null and p.updated_at = p_since and p.piece_key > p_after)))
    order by p.updated_at, p.piece_key
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end $$;

revoke all on function public.toneturn_piece_state_put(jsonb) from public, anon;
revoke all on function public.toneturn_piece_state_get(timestamptz, text, int, text[]) from public, anon;
grant execute on function public.toneturn_piece_state_put(jsonb) to authenticated;
grant execute on function public.toneturn_piece_state_get(timestamptz, text, int, text[]) to authenticated;
