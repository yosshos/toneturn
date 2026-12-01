-- The safety floor for the closed beta (owner decisions 2026-12-01; docs/ZOOMOUT-PRODUCT-2026-12-01.md group 1).
-- DRAFT: not applied. Unplanned lane (SPEC-SOCIAL §6): the highest version present (20261230000000) plus one second,
-- below the next planned version (20261231000000 PM). No dependencies.
--
-- DRY RUN FIRST (memory owner-blanket-ok): run the whole file inside `begin; … rollback;` with the census below, then
-- apply for real.
--   census before:  select count(*) from public.toneturn_digest_links;                        -- expected 0 (TV P5)
--                   select count(*) from public.toneturn_class_members m join public.toneturn_profiles p on p.id = m.user_id
--                     where p.birth_year is null or public.toneturn_is_young(m.user_id);       -- existing members under 13 / unknown
--   checks inside:  select public.toneturn_digest('x' || repeat('a', 30));                     -- null
--                   select pg_get_function_identity_arguments(oid) from pg_proc where proname = 'toneturn_class_create';  -- one row: (text, text, integer)
--
-- 1. Parent link OFF (TV P5): the anonymous, never-expiring link to a minor's data goes dark until TEACHER-CLASS 1b
--    rebuilds it with sign-in and a 30-day expiry. The client hides it too (src/engine/safety.ts PARENT_LINK_ON).
-- 2. Classes are 13+ only at launch: creating and joining a class need a known birth year with age >= 13 (the same
--    end-of-year rounding as toneturn_is_young: extract(year from now()) - birth_year - 1).

-- ---------------------------------------------------------------- 1. parent link off

-- No link stays usable: every stored link is removed (live: 0) and the reader answers null for any token.
delete from public.toneturn_digest_links;

-- latest: 20261219000000_toneturn_xp_only_rows.sql:50 (same signature, body replaced)
create or replace function public.toneturn_digest(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  -- The parent link is off until it is rebuilt with sign-in and an expiry (TV P5, TEACHER-CLASS 1b).
  return null;
end $$;
revoke all on function public.toneturn_digest(text) from public, anon;
grant execute on function public.toneturn_digest(text) to authenticated;

-- latest: 20261219000000_toneturn_xp_only_rows.sql:36 (same signature): refuses with a clear message
create or replace function public.toneturn_digest_link_create()
returns text language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'parent link is off';
end $$;
revoke all on function public.toneturn_digest_link_create() from public, anon;
grant execute on function public.toneturn_digest_link_create() to authenticated;

-- The progress-over-time reader of the same token, where a server has it (it is not in this repo's migrations).
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'toneturn_digest_snapshots') then
    execute (select string_agg(format('revoke all on function public.toneturn_digest_snapshots(%s) from public, anon',
                                      pg_get_function_identity_arguments(p.oid)), '; ')
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'toneturn_digest_snapshots');
  end if;
end $$;

-- ---------------------------------------------------------------- 2. classes 13+ only

-- latest: 20261216000000_toneturn_teacher_1a.sql:83. Gains p_birth_year (written only when the stored year is null,
-- as class_join does) and the 13+ rule. The 2-argument form is dropped; an old client's 2-argument call resolves to
-- the new function through the default.
drop function if exists public.toneturn_class_create(text, text);
create or replace function public.toneturn_class_create(p_name text, p_kind text default 'group', p_birth_year int default null)
returns table (id uuid, code text) language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  k text := case when p_kind = 'studio' then 'studio' else 'group' end;
  c text;
  r public.toneturn_classes;
  v_by int;
begin
  if me is null then raise exception 'sign in first'; end if;
  select p.birth_year into v_by from public.toneturn_profiles p where p.id = me;
  if v_by is null then
    if p_birth_year is null or p_birth_year < 1900 or p_birth_year > extract(year from now())::int then raise exception 'birth year needed'; end if;
    insert into public.toneturn_profiles (id, birth_year) values (me, p_birth_year)
    on conflict (id) do update set birth_year = excluded.birth_year where public.toneturn_profiles.birth_year is null;
    v_by := p_birth_year;
  end if;
  if extract(year from now())::int - v_by - 1 < 13 then raise exception 'classes are 13+'; end if;
  if (select count(*) from public.toneturn_classes x where x.teacher = me) >= 20 then raise exception 'too many classes'; end if;
  if k = 'studio' and exists (select 1 from public.toneturn_classes x where x.teacher = me and x.kind = 'studio') then raise exception 'one studio'; end if;
  loop
    c := public.toneturn_room_code();
    exit when not exists (select 1 from public.toneturn_classes x where x.code = c);
  end loop;
  insert into public.toneturn_classes (code, teacher, name, kind, board_hidden, code_expires_at)
  values (c, me, coalesce(nullif(left(regexp_replace(btrim(coalesce(p_name, '')), '[[:cntrl:]]', '', 'g'), 40), ''), case when k = 'studio' then 'Studio' else 'Class' end),
          k, true, case when k = 'group' then now() + interval '14 days' end)
  returning * into r;
  return query select r.id, r.code;
end $$;
revoke execute on function public.toneturn_class_create(text, text, int) from public, anon;
grant execute on function public.toneturn_class_create(text, text, int) to authenticated;

-- latest: 20261216000000_toneturn_teacher_1a.sql:108 (same signature). Adds the 13+ rule for a new member; a member
-- already in the class (re-join, name change) is not refused here.
create or replace function public.toneturn_class_join(p_code text, p_name text default null, p_birth_year int default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.toneturn_classes;
  v_by int;
  nm text := nullif(left(regexp_replace(btrim(coalesce(p_name, '')), '[[:cntrl:]]', '', 'g'), 40), '');
begin
  if me is null then raise exception 'sign in first'; end if;
  select * into r from public.toneturn_classes x where x.code = upper(btrim(p_code));
  if r.id is null then raise exception 'class not found'; end if;
  if r.teacher = me then return r.id; end if;
  if exists (select 1 from public.toneturn_class_members m where m.class_id = r.id and m.user_id = me) then
    if nm is not null then update public.toneturn_teacher_students set name = nm, updated_at = now() where teacher = r.teacher and student = me; end if;
    return r.id;
  end if;
  if r.code_expires_at is not null and r.code_expires_at < now() then raise exception 'code expired'; end if;
  select p.birth_year into v_by from public.toneturn_profiles p where p.id = me;
  if v_by is null then
    if p_birth_year is null or p_birth_year < 1900 or p_birth_year > extract(year from now())::int then raise exception 'birth year needed'; end if;
    update public.toneturn_profiles set birth_year = p_birth_year where id = me;
    v_by := p_birth_year;
  end if;
  if extract(year from now())::int - v_by - 1 < 13 then raise exception 'classes are 13+'; end if;
  if (select count(*) from public.toneturn_class_members m where m.class_id = r.id) >= 200 then raise exception 'class is full'; end if;
  insert into public.toneturn_class_members (class_id, user_id) values (r.id, me) on conflict do nothing;
  if nm is not null then update public.toneturn_teacher_students set name = nm, updated_at = now() where teacher = r.teacher and student = me; end if;
  return r.id;
end $$;
revoke execute on function public.toneturn_class_join(text, text, int) from public, anon;
grant execute on function public.toneturn_class_join(text, text, int) to authenticated;
