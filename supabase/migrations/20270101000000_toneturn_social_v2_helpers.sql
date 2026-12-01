-- SPEC-SOCIAL v2.7 S0 (§6 order 2): "Share my stats" enforced on the server, the age authority, the support path,
-- pins and the own-week XP helpers. Bodies copied from the spec (§2.1, §2.2, §2.6, §3.3); built for the safety floor
-- of the closed beta (owner 2026-12-01, docs/ZOOMOUT-PRODUCT-2026-12-01.md group 1, item "shareStats enforced").
--
-- DRAFT: not applied. ORDER: the spec puts PM's 20261231000000_toneturn_progress_model.sql before this file, but S0 has
-- no real dependency on it (SPEC-SOCIAL §6: "No dependencies, so TV phase 0 can call toneturn_week_xp_own"); it may be
-- applied before PM. Apply 20261230000001_toneturn_safety_floor.sql first (independent), then this file, then the
-- interim friends reader 20270101000001_toneturn_friends_share_interim.sql (which calls toneturn_share_level).
--
-- DRY RUN FIRST (memory owner-blanket-ok): `begin; <this file>; <checks>; rollback;`, then apply.
--   census before: select settings ->> 'shareStats' s, count(*) from public.toneturn_profiles group by 1;
--                  select count(*) filter (where birth_year is null) unknown_age, count(*) from public.toneturn_profiles;
--   checks inside: select share_stats, count(*) from public.toneturn_profiles group by 1;       -- the backfill
--                  -- fixture social-profile-columns (§2.6), as an authenticated user (set local role authenticated;
--                  -- set local request.jwt.claims = '{"sub":"<uid>"}'):
--                  --   the pushSettings upsert `insert … (id, settings) … on conflict (id) do update set id = excluded.id,
--                  --   settings = excluded.settings` succeeds;
--                  --   `update public.toneturn_profiles set birth_year = 1990 where id = '<uid>'` fails (permission denied);
--                  --   `update public.toneturn_profiles set photo_held = false where id = '<uid>'` fails (permission denied);
--                  select public.toneturn_set_share('activity');   -- 'levels' for a young / unknown-age caller
--                  select * from public.toneturn_my_share();
--
-- NOT in this file (owned elsewhere): toneturn_friends (S1 §3.1; until S1 the interim reader in 20270101000001 serves
-- the friend's share and nulls what it does not allow), toneturn_set_profile's set-once birth year (PM step 2b,
-- A-SOC-PM-3).

-- ---------------------------------------------------------------- §2.1 share level

alter table public.toneturn_profiles add column if not exists share_stats text null;
alter table public.toneturn_profiles drop constraint if exists toneturn_profiles_share_stats_check;
alter table public.toneturn_profiles add constraint toneturn_profiles_share_stats_check
  check (share_stats is null or share_stats in ('levels', 'activity', 'nothing'));

-- Carry-over (round 2 minor 4): the device setting synced in settings.shareStats; the young cap applies on read.
update public.toneturn_profiles set share_stats = settings ->> 'shareStats'
 where share_stats is null and settings ->> 'shareStats' in ('levels', 'activity', 'nothing');

-- internal
create or replace function public.toneturn_share_level(p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select case
       when p.birth_year is null or public.toneturn_is_young(p.id)
         then case when p.share_stats = 'nothing' then 'nothing' else 'levels' end   -- young cap
       else coalesce(p.share_stats, 'activity') end
     from public.toneturn_profiles p where p.id = p_user),
    'levels');
$$;
revoke execute on function public.toneturn_share_level(uuid) from public, anon, authenticated;

create or replace function public.toneturn_set_share(p_share text)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_share is not null and p_share not in ('levels', 'activity', 'nothing') then raise exception 'bad value'; end if;
  -- a missing profile row is created, so no choice is lost (round 4 M3); null: back to the default
  insert into public.toneturn_profiles (id, share_stats)
  values (me, case when p_share = 'activity' then 'levels' else p_share end)       -- a new row has no birth year: capped
  on conflict (id) do update
    set share_stats = case when p_share = 'activity'
                            and (public.toneturn_profiles.birth_year is null or public.toneturn_is_young(me))
                           then 'levels' else p_share end;                          -- young cap: stored capped, never raised
  return public.toneturn_share_level(me);                                           -- the effective value
end $$;
revoke execute on function public.toneturn_set_share(text) from public, anon;
grant execute on function public.toneturn_set_share(text) to authenticated;

-- The client's reader of its own server values (rounds 3–4 minor 5, 4): the effective share, the stored birth year and
-- the young flag the server enforces.
create or replace function public.toneturn_my_share()
returns table (share text, birth_year int, young boolean, capped boolean)
language sql stable security definer set search_path = '' as $$
  select public.toneturn_share_level((select auth.uid())),
         (select p.birth_year from public.toneturn_profiles p where p.id = (select auth.uid())),
         public.toneturn_is_young((select auth.uid())),                 -- the server's own, null-unaware (null year → false)
         coalesce((select p.birth_year is null or public.toneturn_is_young(p.id)
                   from public.toneturn_profiles p where p.id = (select auth.uid())), true);   -- the one client gate
$$;
revoke execute on function public.toneturn_my_share() from public, anon;
grant execute on function public.toneturn_my_share() to authenticated;

-- ---------------------------------------------------------------- §3.3 pins

-- NOT internal (round 2 B1): it runs inside a CHECK on toneturn_profiles, which the client upserts as authenticated.
create or replace function public.toneturn_pins_ok(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case when jsonb_typeof(p) = 'array' then
    jsonb_array_length(p) <= 3
    and not exists (
      select 1 from jsonb_array_elements(p) as e(value)
      where case when jsonb_typeof(e.value) <> 'object' then true
                 else coalesce(e.value ->> 'b', '') !~ '^([A-Z][0-9]{2}(:[a-z0-9-]{1,32})?|tech:g-[a-z0-9:-]{1,40})$'
                   or (e.value ? 't' and jsonb_typeof(e.value -> 't') <> 'null' and (e.value ->> 't') !~ '^[1-4]$')
                   or exists (select 1 from jsonb_object_keys(e.value) k where k not in ('b', 't')) end)
  else false end, false);
$$;
revoke execute on function public.toneturn_pins_ok(jsonb) from public, anon;
grant execute on function public.toneturn_pins_ok(jsonb) to authenticated;
alter table public.toneturn_profiles add column if not exists pins jsonb not null default '[]'::jsonb;
alter table public.toneturn_profiles drop constraint if exists toneturn_profiles_pins_shape;
alter table public.toneturn_profiles add constraint toneturn_profiles_pins_shape check (public.toneturn_pins_ok(pins));

create or replace function public.toneturn_set_pins(p_pins jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  if not public.toneturn_pins_ok(coalesce(p_pins, '[]'::jsonb)) then raise exception 'bad pins'; end if;
  update public.toneturn_profiles set pins = coalesce(p_pins, '[]'::jsonb) where id = me;
end $$;
revoke execute on function public.toneturn_set_pins(jsonb) from public, anon;
grant execute on function public.toneturn_set_pins(jsonb) to authenticated;

-- ---------------------------------------------------------------- §2.2 own week start and week XP

-- internal. weekStartLog entries {from: 'YYYY-MM-DD', weekStart: 0..6 (0 = Sunday), at}; seed '0000-01-01' = Monday.
create or replace function public.toneturn_own_week_start(p_user uuid, p_day date)
returns date language plpgsql stable security definer set search_path = '' as $$
declare
  lg jsonb;
  e jsonb;
  w_old int;
  w_new int;
  f date;
  s0 date;
  nxt date;
  n date;
begin
  select case when jsonb_typeof(p.settings -> 'weekStartLog') = 'array' then p.settings -> 'weekStartLog' else '[]'::jsonb end,
         case when (p.settings ->> 'weekStart') ~ '^[0-6]$' then (p.settings ->> 'weekStart')::int else 1 end
    into lg, w_new
    from public.toneturn_profiles p where p.id = p_user;
  lg := coalesce(lg, '[]'::jsonb);
  w_new := coalesce(w_new, 1);
  -- the latest valid entry in force on p_day (text compare: ISO dates sort, and '0000-01-01' never casts)
  select x.value into e from jsonb_array_elements(lg) as x(value)
   where x.value ->> 'from' ~ '^\d{4}-\d{2}-\d{2}$' and x.value ->> 'weekStart' ~ '^[0-6]$'
     and x.value ->> 'from' <= p_day::text
   order by x.value ->> 'from' desc, x.value ->> 'at' desc limit 1;
  if e is null then
    return p_day - ((extract(dow from p_day)::int - w_new + 7) % 7);
  end if;
  w_new := (e ->> 'weekStart')::int;
  select (x.value ->> 'weekStart')::int into w_old from jsonb_array_elements(lg) as x(value)
   where x.value ->> 'from' ~ '^\d{4}-\d{2}-\d{2}$' and x.value ->> 'weekStart' ~ '^[0-6]$'
     and x.value ->> 'from' < e ->> 'from'
   order by x.value ->> 'from' desc, x.value ->> 'at' desc limit 1;
  w_old := coalesce(w_old, 1);
  if e ->> 'from' < '0001-01-01' or w_old = w_new then
    return p_day - ((extract(dow from p_day)::int - w_new + 7) % 7);
  end if;
  f := (e ->> 'from')::date;
  s0 := f - ((extract(dow from f)::int - w_old + 7) % 7);   -- the old-rule week that holds the change
  nxt := s0 + 7;
  n := nxt + ((w_new - extract(dow from nxt)::int + 7) % 7); -- the first new-rule week start
  if p_day < nxt then return s0; end if;
  if p_day < n then return nxt; end if;                     -- the stub week [nxt, n - 1] (TV §4.2)
  return p_day - ((extract(dow from p_day)::int - w_new + 7) % 7);
end $$;
revoke execute on function public.toneturn_own_week_start(uuid, date) from public, anon, authenticated;

-- internal
create or replace function public.toneturn_week_xp_own(p_user uuid)
returns int language sql stable security definer set search_path = '' as $$
  with z as (select coalesce(nullif(p.tz, ''), 'UTC') as tz from public.toneturn_profiles p where p.id = p_user),
       w as (select public.toneturn_own_week_start(p_user, (now() at time zone (select tz from z))::date) as ws)
  select coalesce(sum(x.xp), 0)::int from public.toneturn_lesson_results x
  where x.user_id = p_user
    and x.completed_at >= ((select ws from w)::timestamp at time zone (select tz from z));
$$;
revoke execute on function public.toneturn_week_xp_own(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- §2.6 profile column privileges

-- A column-level revoke does nothing while a table-level grant exists, so the table-level INSERT / UPDATE go and only
-- the columns the client writes directly come back. birth_year and photo_held are written only by verified RPCs.
revoke insert, update on public.toneturn_profiles from authenticated;
grant insert (id, settings) on public.toneturn_profiles to authenticated;      -- pushSettings' upsert (cloud.ts:206)
grant update (id, settings, share_stats, pins) on public.toneturn_profiles to authenticated;
-- id: PostgREST's merge-duplicates upsert puts every payload column, the conflict key included, into DO UPDATE SET
-- (round 4 B1). Harmless: the own-row policy's WITH CHECK (auth.uid() = id) and the FK pin it to the caller's id.
-- SELECT is unchanged. share_stats is capped on read; pins is checked by toneturn_profiles_pins_shape.

create or replace function public.toneturn_admin_set_birth_year(p_user uuid, p_year int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  if p_year is null or p_year < 1900 or p_year > extract(year from now())::int then raise exception 'bad year'; end if;
  update public.toneturn_profiles p
     set birth_year = p_year,
         settings = jsonb_set(coalesce(p.settings, '{}'::jsonb), '{birthYear}', to_jsonb(p_year), true)
   where p.id = p_user;
  if not found then raise exception 'not found'; end if;
end $$;
revoke execute on function public.toneturn_admin_set_birth_year(uuid, int) from public, anon;
grant execute on function public.toneturn_admin_set_birth_year(uuid, int) to authenticated;   -- gated inside

-- ---------------------------------------------------------------- §2.6 contact support (no email shown or sent)

create table if not exists public.toneturn_support_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('birth-year', 'account', 'other')),
  year int check (year is null or year between 1900 and 2100),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists toneturn_support_requests_user on public.toneturn_support_requests (user_id, created_at);
alter table public.toneturn_support_requests enable row level security;
revoke all on public.toneturn_support_requests from anon, authenticated;

create or replace function public.toneturn_support_request(p_kind text, p_note text default null, p_year int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_kind not in ('birth-year', 'account', 'other') then raise exception 'bad kind'; end if;
  if p_kind = 'birth-year' and (p_year is null or p_year < 1900 or p_year > extract(year from now())::int) then
    raise exception 'bad year';
  end if;
  perform pg_advisory_xact_lock(hashtext('toneturn_support:' || me::text));     -- the count and insert are atomic
  if (select count(*) from public.toneturn_support_requests r where r.user_id = me and r.created_at > now() - interval '1 day') >= 3 then
    raise exception 'too many requests today';
  end if;
  insert into public.toneturn_support_requests (user_id, kind, year, note)
  values (me, p_kind, case when p_kind = 'birth-year' then p_year end,
          case when public.toneturn_is_young(me) or
                    (select p.birth_year from public.toneturn_profiles p where p.id = me) is null
               then null else left(nullif(btrim(p_note), ''), 500) end);
end $$;

create or replace function public.toneturn_support_open()
returns table (id bigint, user_id uuid, name text, kind text, year int, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  return query
  select r.id, r.user_id, public.toneturn_public_name(r.user_id), r.kind, r.year, r.note, r.created_at
  from public.toneturn_support_requests r where r.status = 'open' order by r.created_at;
end $$;

create or replace function public.toneturn_support_done(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  update public.toneturn_support_requests r set status = 'done' where r.id = p_id;
  if not found then raise exception 'not found'; end if;
end $$;

revoke execute on function public.toneturn_support_request(text, text, int) from public, anon;
revoke execute on function public.toneturn_support_open() from public, anon;
revoke execute on function public.toneturn_support_done(bigint) from public, anon;
grant execute on function public.toneturn_support_request(text, text, int) to authenticated;
grant execute on function public.toneturn_support_open() to authenticated;      -- gated inside
grant execute on function public.toneturn_support_done(bigint) to authenticated;  -- gated inside
